"""Data update coordinator for Refract."""

from __future__ import annotations

from dataclasses import dataclass
import time
from datetime import timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .analytics import (
    average_minutes,
    average_movie_minutes,
    build_backlog,
    build_finish,
    build_top_picks,
    build_wraps,
    build_year_wraps,
    iter_watch_records,
    finish_lookups,
    busiest_day,
    daily_counts,
    iter_episode_watches,
    iter_play_dates,
    parse_calendar,
    pick_candidates,
    poster_candidates,
    upcoming,
    watch_counts,
    weekly_series,
    weekly_stats,
)
from .api import (
    RefractApiClient,
    RefractAuthError,
    RefractError,
    RefractRateLimitError,
    RefractScopeError,
)
from .const import (
    CONF_FETCH_HISTORY,
    CONF_SCAN_INTERVAL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    HISTORY_REFRESH_MINUTES,
    ISSUE_MISSING_PERMISSIONS,
    LOGGER,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
    SCOPE_HISTORY,
    SCOPE_LIBRARY,
    SCOPE_PROFILE,
    SCOPE_RECHECK_MINUTES,
    TMDB_IMAGE_BASE,
    missing_permissions_issue_id,
)
from .tmdb import TmdbClient
from .util import flatten_numbers

# What reading the history or the TMDB cache can raise on data of an unexpected shape
_SHAPE_ERRORS = (TypeError, ValueError, AttributeError, KeyError, IndexError, OverflowError)


def scan_interval_minutes(options: Any) -> int:
    """The polling interval from the options, kept inside the range the options form allows."""
    value = options.get(CONF_SCAN_INTERVAL, DEFAULT_SCAN_INTERVAL)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value:
        return DEFAULT_SCAN_INTERVAL
    return int(min(max(value, MIN_SCAN_INTERVAL), MAX_SCAN_INTERVAL))


def _update_failed(err: RefractRateLimitError) -> UpdateFailed:
    """UpdateFailed that carries Refract's Retry-After (Home Assistant versions that know it)."""
    wait = min(max(err.retry_after or 0, 30), 3600) if err.retry_after else None
    if wait is not None:
        try:
            return UpdateFailed(str(err), retry_after=wait)
        except TypeError:  # older Home Assistant: the normal interval applies
            pass
    return UpdateFailed(str(err))


class RefractCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Polls Refract and shares the result with every entity."""

    config_entry: ConfigEntry

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        api: RefractApiClient,
        tmdb: TmdbClient | None = None,
    ) -> None:
        self._shape_logged = False
        minutes = scan_interval_minutes(entry.options)
        super().__init__(
            hass,
            LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(minutes=minutes),
        )
        self.api = api
        self.tmdb = tmdb
        self._history: dict[str, Any] | None = None
        self._history_stale = False
        self._denied: dict[str, float] = {}  # scope -> when to ask again after a 403
        self._shape_warned = False

    def invalidate_history(self) -> None:
        """Fetch the watch history again on the next refresh (after a write)."""
        self._history_stale = True

    async def _async_history(self, has_scope: bool) -> dict[str, Any] | None:
        """Watch history, refreshed at most hourly because it is many pages."""
        if not self.config_entry.options.get(CONF_FETCH_HISTORY, True) or not has_scope:
            return None
        now = dt_util.utcnow()
        if (
            self._history
            and not self._history_stale
            and now - self._history["at"] < timedelta(minutes=HISTORY_REFRESH_MINUTES)
        ):
            return self._history
        try:
            episodes = await self.api.get_episode_history()
            movies = await self.api.get_movie_history()
        except RefractAuthError:
            raise
        except RefractError as err:
            LOGGER.debug("Could not refresh the watch history, keeping the last copy: %s", err)
            return self._history
        try:
            return self._parse_history(episodes, movies, now)
        except _SHAPE_ERRORS as err:
            if not self._shape_warned:
                self._shape_warned = True
                LOGGER.warning(
                    "The watch history from Refract could not be read (%s); keeping the last copy", type(err).__name__
                )
            return self._history

    def _parse_history(self, episodes: list[dict], movies: list[dict], now) -> dict[str, Any]:
        episode_watches = list(iter_episode_watches(episodes))
        movie_plays = list(iter_play_dates(movies))
        LOGGER.debug(
            "Watch history: %d episode entries and %d movie entries from Refract, %d and %d with a usable date",
            len(episodes),
            len(movies),
            len(episode_watches),
            len(movie_plays),
        )
        if (episodes and not episode_watches) or (movies and not movie_plays):
            LOGGER.warning(
                "Refract returned watch history but no dates could be read from it, so 'Last 7 days' "
                "and 'Average per week' will be empty. Please report this; the fields of an entry are: %s",
                sorted(str(k) for k in (episodes or movies)[0])[:30],
            )
        self._history = {
            "episodes": episode_watches,
            "movies": movie_plays,
            "episode_counts": watch_counts(episodes, "show"),
            "movie_counts": watch_counts(movies, "movie"),
            "records": iter_watch_records(episodes, movies),
            "at": now,
        }
        self._history_stale = False
        return self._history

    def _report_permissions(self, scopes: dict[str, bool]) -> None:
        """A repair when the key can read neither the library nor the history: nothing is left to show."""
        issue_id = missing_permissions_issue_id(self.config_entry.entry_id)
        if not scopes.get(SCOPE_LIBRARY) and not scopes.get(SCOPE_HISTORY):
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                issue_id,
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key=ISSUE_MISSING_PERMISSIONS,
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, issue_id)

    async def _async_update_data(self) -> dict[str, Any]:
        scopes: dict[str, bool] = {}

        async def guard(scope: str, func, default):
            """Run a call; a 403 means the key simply lacks that permission (asked again in an hour)."""
            if time.monotonic() < self._denied.get(scope, 0.0):
                scopes.setdefault(scope, False)
                return default
            try:
                result = await func()
            except RefractScopeError:
                scopes.setdefault(scope, False)
                self._denied[scope] = time.monotonic() + SCOPE_RECHECK_MINUTES * 60
                return default
            scopes[scope] = True
            self._denied.pop(scope, None)
            return result

        try:
            me = await guard(SCOPE_PROFILE, self.api.get_me, None)
            library = await guard(SCOPE_LIBRARY, self.api.get_library, [])
            today = dt_util.now().date()
            calendar = await guard(
                SCOPE_LIBRARY, lambda: self.api.get_calendar(today.isoformat(), 31), None
            )
            up_next = await guard(SCOPE_HISTORY, self.api.get_up_next, [])
            stats = await guard(SCOPE_HISTORY, self.api.get_stats, {})
            history = await self._async_history(bool(scopes.get(SCOPE_HISTORY)))
        except RefractAuthError as err:
            raise ConfigEntryAuthFailed("Refract API key rejected") from err
        except RefractRateLimitError as err:
            raise _update_failed(err) from err
        except RefractError as err:
            raise UpdateFailed(str(err)) from err
        self._report_permissions(scopes)

        if isinstance(stats, dict) and set(stats) == {"data"} and isinstance(stats["data"], dict):
            stats = stats["data"]
        library = library or []
        up_next = up_next or []
        if not self._shape_logged and library:
            self._shape_logged = True
            sample = next((i for i in library if i.get("type") == "show"), library[0])
            LOGGER.debug(
                "Library item fields (names only): %s; progress fields: %s",
                sorted(str(k) for k in sample)[:40],
                sorted(str(k) for k in (sample.get("progress") if isinstance(sample.get("progress"), dict) else {}))[:40],
            )
        flat = dict(flatten_numbers(stats)) if isinstance(stats, dict) else {}
        per_item, per_episode = average_minutes(flat)

        # Posters (optional, needs the user's own TMDB key)
        posters: dict[int, str] = {}
        if self.tmdb and up_next:
            wanted = poster_candidates(up_next)
            await self.tmdb.async_lookup(wanted)
            posters = {i: url for i in wanted if (url := self.tmdb.poster_url(i))}

        # Weekly numbers from the cached history
        analytics = None
        if history:
            episode_days = [day for day, _ in history["episodes"]]
            days = daily_counts(episode_days, history["movies"], today)
            week = weekly_stats(
                history["episodes"],
                history["movies"],
                today,
                episode_default=per_episode or per_item,
                movie_default=average_movie_minutes(flat) or per_item,
            )
            analytics = {
                "days": days,
                "episodes": sum(d["episodes"] for d in days),
                "movies": sum(d["movies"] for d in days),
                "busiest": busiest_day(days),
                "average": {
                    **week,
                    "weekly": weekly_series(history["episodes"], history["movies"], today),
                    "avg_minutes_per_item": round(per_item) if per_item else None,
                    "estimated": True,
                },
            }

        # Episode counts and runtimes for "Still to finish" that Refract's library doesn't give
        finish_details: dict[str, dict[str, Any]] = {}
        if self.tmdb and library:
            show_ids, movie_ids = finish_lookups(library)
            finish_details = await self.tmdb.async_details(show_ids, movie_ids)

        # Most watched actor, director, writer, decade, genre and country, and the monthly wraps
        # (both use the TMDB details, which need the TMDB key; the wraps also work without)
        top_picks = None
        wraps = None
        records = (history or {}).get("records") or []
        profiles: dict[str, dict[str, Any]] = {}
        candidates = (
            pick_candidates(
                library,
                (history or {}).get("episode_counts", {}),
                (history or {}).get("movie_counts", {}),
            )
            if library
            else []
        )
        if self.tmdb and (candidates or records):
            # The titles of the months the wraps show come first, then the most watched ones
            recent = [
                (r["kind"], r["id"])
                for r in sorted(records, key=lambda r: r["day"], reverse=True)
                if r["id"] is not None and r["day"] >= (dt_util.now().date() - timedelta(days=400)).isoformat()
            ]
            wanted = list(dict.fromkeys(recent + [(c["kind"], c["id"]) for c in candidates]))
            profiles = await self.tmdb.async_profiles(wanted)
        try:
            if self.tmdb and library:
                top_picks = build_top_picks(
                    candidates,
                    profiles,
                    per_episode or per_item,
                    average_movie_minutes(flat) or per_item,
                    TMDB_IMAGE_BASE,
                )
            if records:
                wraps = build_wraps(
                    records,
                    profiles,
                    dt_util.now().date(),
                    per_episode or per_item,
                    average_movie_minutes(flat) or per_item,
                    TMDB_IMAGE_BASE,
                )
                wraps["years"] = build_year_wraps(
                    records,
                    profiles,
                    dt_util.now().date(),
                    per_episode or per_item,
                    average_movie_minutes(flat) or per_item,
                    TMDB_IMAGE_BASE,
                )
        except _SHAPE_ERRORS as err:
            # Cached TMDB data of an unexpected shape: drop it (it is fetched again) and go on without it
            LOGGER.warning("The cached TMDB details could not be used (%s); they are fetched again", type(err).__name__)
            if self.tmdb:
                self.tmdb.reset_profiles()
            top_picks = wraps = None

        anime_titles = {
            str(i.get("title")).lower() for i in library if i.get("is_anime") and i.get("title")
        }
        return {
            "scopes": scopes,
            "me": me,
            "library": library,
            "watchlist": [i for i in library if i.get("status") == "planned"],
            "calendar": calendar,
            "airing": upcoming(parse_calendar(calendar), today, 7, anime_titles),
            "up_next": up_next,
            "stats": stats or {},
            "posters": posters,
            "backlog": build_backlog(up_next, posters, per_episode),
            "finish": build_finish(
                library,
                up_next,
                per_episode or per_item,
                average_movie_minutes(flat) or per_item,
                finish_details,
            ),
            "analytics": analytics,
            "top_picks": top_picks,
            "wraps": wraps,
            "history_enabled": bool(self.config_entry.options.get(CONF_FETCH_HISTORY, True)),
        }


@dataclass
class RefractData:
    """Runtime data stored on the config entry."""

    api: RefractApiClient
    coordinator: RefractCoordinator


type RefractConfigEntry = ConfigEntry[RefractData]
