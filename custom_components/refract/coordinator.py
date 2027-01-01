"""Data update coordinator for Refract."""

from __future__ import annotations

from dataclasses import dataclass
import time
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .analytics import (
    ALL_COUNTRIES,
    CALENDAR_WINDOW_DAYS,
    UPCOMING_GAME_WINDOWS,
    average_minutes,
    average_movie_minutes,
    build_backlog,
    build_finish,
    build_top_picks,
    build_out_now_movies,
    build_upcoming_episodes,
    build_upcoming_games,
    build_upcoming_movies,
    build_wraps,
    build_year_wraps,
    iter_game_sessions,
    iter_watch_records,
    finish_lookups,
    busiest_day,
    daily_counts,
    iter_episode_watches,
    iter_play_dates,
    parse_calendar,
    pick_candidates,
    poster_candidates,
    steam_lookups,
    upcoming,
    upcoming_episode_lines,
    upcoming_movie_ids,
    watch_counts,
    weekly_series,
    weekly_stats,
)
from .api import (
    RefractApiClient,
    RefractAuthError,
    RefractConnectionError,
    RefractError,
    RefractRateLimitError,
    RefractRequestError,
    RefractScopeError,
    RefractSyncResetError,
)
from .const import (
    CONF_FETCH_HISTORY,
    CONF_SCAN_INTERVAL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    FEED_MAX_PAGES,
    FEED_PAUSE_MINUTES,
    FEED_REFRESH_GAP_SECONDS,
    HISTORY_FEED_MINUTES,
    HISTORY_REFRESH_MINUTES,
    ISSUE_MISSING_PERMISSIONS,
    LATER_CALENDAR_MINUTES,
    LATER_CALENDAR_RETRY_MINUTES,
    LOGGER,
    MAX_SCAN_INTERVAL,
    MIN_SCAN_INTERVAL,
    SCOPE_HISTORY,
    SCOPE_LIBRARY,
    SCOPE_PROFILE,
    SCOPE_RECHECK_MINUTES,
    TMDB_BACKDROP_BASE,
    TMDB_IMAGE_BASE,
    missing_permissions_issue_id,
)
from .steam import SteamCovers
from .tmdb import TmdbClient
from .util import flatten_numbers

# Changes after which the watch history (or the play sessions) are worth reading again
_WATCH_CHANGES = frozenset({"episode_watch", "movie_play", "show_rewatch", "game_session", "game_playthrough"})
# Changes to things the integration doesn't read (Refract's ratings): no refresh for those. Any other
# type, known or new, refreshes, so a change Refract adds later is never missed.
_IGNORED_CHANGES = frozenset({"rating", "game_rating"})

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
        steam: SteamCovers | None = None,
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
        self.steam = steam
        # the calendar windows after the first 31 days, for "Upcoming games": (when read, the windows)
        self._later_calendar: tuple[float, date, list[Any]] | None = None
        self._episode_lines: list[dict[str, Any]] = []  # of the last update, see upcoming_episode_lines
        self._history: dict[str, Any] | None = None
        self._history_stale = False
        self._denied: dict[str, float] = {}  # scope -> when to ask again after a 403
        self._shape_warned = False
        # Changes feed (see async_poll_changes)
        self._cursor: str | None = None
        self._feed_paused_until = 0.0
        self._feed_pending = False
        self._feed_active = False
        self._history_feed_stale = False
        self._last_refresh = 0.0
        self._probe_paused_until = 0.0
        self._probe_allowed = False  # only after a failure the check can tell is over (connection, rate limit)
        self._probe_failures = 0  # refreshes the check started that failed again: it backs off
        self._refreshing = False
        self._polling = False
        self._history_gen = 0  # bumped by every reason to read the history again
        # after a failed history read: when to try again (it is many pages; a retry on every refresh
        # would hit Refract's rate limit over and over)
        self._history_next_try: datetime | None = None
        self._history_failures = 0
        self._history_reads = 0
        self._wraps_cache: tuple[tuple, Any] | None = None
        self._setup_readable: set[str] | None = None  # the endpoints that answered when the entities were made

    def invalidate_history(self) -> None:
        """A watch was written: read the history again, but at most every HISTORY_FEED_MINUTES.

        The history is many pages; re-reading it after every episode marked in a binge (and again when
        the changes feed reports the same watch) would cost far more than the few minutes it waits.
        """
        self._history_feed_stale = True
        self._history_gen += 1

    def _history_due(self) -> bool:
        """A watch is waiting for the history and the copy is old enough to read it again."""
        now = dt_util.utcnow()
        return bool(
            self._history_feed_stale
            and self._history
            and now - self._history["at"] >= timedelta(minutes=HISTORY_FEED_MINUTES)
            and (self._history_next_try is None or now >= self._history_next_try)
        )

    async def _async_history(self, has_scope: bool) -> dict[str, Any] | None:
        """Watch history, refreshed at most hourly because it is many pages."""
        if not self.config_entry.options.get(CONF_FETCH_HISTORY, True) or not has_scope:
            # nothing to wait for: a watch can't reach a history that isn't read
            self._history_feed_stale = False
            return None
        now = dt_util.utcnow()
        gen = self._history_gen
        if self._history_next_try is not None and now < self._history_next_try:
            return self._history  # the last read failed (also a first one): wait before trying the many pages again
        if self._history and not self._history_stale:
            age = now - self._history["at"]
            feed_due = self._history_feed_stale and age >= timedelta(minutes=HISTORY_FEED_MINUTES)
            if not feed_due and age < timedelta(minutes=HISTORY_REFRESH_MINUTES):
                return self._history
        try:
            episodes = await self.api.get_episode_history()
            movies = await self.api.get_movie_history()
        except RefractAuthError:
            raise
        except RefractError as err:
            self._history_failed(now, err)
            return self._history
        sessions = await self._async_game_sessions()
        try:
            history = self._parse_history(episodes, movies, now, sessions, gen)
        except _SHAPE_ERRORS as err:
            if not self._shape_warned:
                self._shape_warned = True
                LOGGER.warning(
                    "The watch history from Refract could not be read (%s); keeping the last copy", type(err).__name__
                )
            self._history_failed(now, err)  # an answer that can't be read is waited for like one that failed
            return self._history
        self._history_failures = 0
        self._history_next_try = None
        return history

    def _history_failed(self, now: datetime, err: Exception) -> None:
        """Wait before the next try of the history: 10, 20, 40, then 60 minutes, or Retry-After if longer."""
        self._history_failures += 1
        wait = min(HISTORY_FEED_MINUTES * 2 ** (self._history_failures - 1), HISTORY_REFRESH_MINUTES) * 60
        if isinstance(err, RefractRateLimitError) and err.retry_after:
            wait = max(wait, min(err.retry_after, 3600))
        self._history_next_try = now + timedelta(seconds=wait)
        LOGGER.debug(
            "Could not refresh the watch history (%s); keeping the last copy, next try in %d min",
            type(err).__name__,
            wait // 60,
        )

    async def _async_game_sessions(self) -> list[dict] | None:
        """Play sessions for the wraps; None (the last copy is kept) when Refract can't give them."""
        try:
            return await self.api.get_game_sessions()
        except RefractAuthError:
            raise
        except RefractError as err:
            LOGGER.debug("No game sessions from Refract (%s)", type(err).__name__)
            return None

    def _parse_history(
        self, episodes: list[dict], movies: list[dict], now, sessions: list[dict] | None = None, gen: int | None = None
    ) -> dict[str, Any]:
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
            "games": iter_game_sessions(sessions)
            if sessions is not None
            else (self._history or {}).get("games", []),
            "at": now,
            "read": self._history_reads + 1,  # which read this is (the wraps are rebuilt for a new one)
        }
        self._history_reads += 1
        # a watch written while the pages were being read may not be in them: keep it waiting
        if gen is None or gen == self._history_gen:
            self._history_stale = False
            self._history_feed_stale = False
        return self._history

    def may_ask_refract(self) -> bool:
        """False while Refract asked to wait (rate limit) or the key was rejected: extra reads (the
        calendar panel) then answer from what is already there."""
        if isinstance(self.last_exception, ConfigEntryAuthFailed):
            return False
        return self.last_update_success or time.monotonic() >= self._probe_paused_until

    # ------------------------------------------------------------ changes feed
    @property
    def feed_status(self) -> dict[str, Any]:
        """For diagnostics: whether the changes feed is followed, and whether it is paused."""
        return {
            "active": self._feed_active,
            "paused": time.monotonic() < self._feed_paused_until,
            "pending": self._feed_pending,
        }

    def _pause_feed(self, seconds: float) -> None:
        self._feed_paused_until = time.monotonic() + seconds
        self._feed_active = False

    async def _async_take_head(self) -> None:
        """Take the feed's "now" before a full read, so a change made during the read is still seen."""
        if self._cursor is not None or time.monotonic() < self._feed_paused_until:
            return
        try:
            self._cursor = await self.api.get_changes_head()
            self._feed_active = True
        except RefractAuthError:
            return  # the reads that follow report it
        except RefractRateLimitError as err:
            self._pause_feed(min(max(err.retry_after or 60, 60), 3600))
        except RefractError as err:
            # switched off (503), not offered to this key, or not there at all: the scan interval still works
            LOGGER.debug("Refract's changes feed is not available (%s); checking again later", type(err).__name__)
            self._pause_feed(FEED_PAUSE_MINUTES * 60)

    async def async_poll_changes(self, _now: Any = None) -> None:
        """Called every minute: read the changes since the last look and refresh when there are any.

        Refreshes come at most every FEED_REFRESH_GAP_SECONDS; a change that arrives sooner waits for
        the next poll. Changes to watches also mark the watch history for a new read.
        """
        if self._polling:
            return  # the last look is still running (slow answers)
        self._polling = True
        try:
            await self._async_poll()
        finally:
            self._polling = False

    async def _async_poll(self) -> None:
        if not self.last_update_success:
            await self._async_probe_recovery()
            return
        if self._cursor is None or time.monotonic() < self._feed_paused_until:
            # no feed to read (paused, or its head comes with the next refresh): a watch waiting for
            # the history, or a reset the feed asked for, still gets its refresh
            if self._history_due():
                self._feed_pending = True
            if self._feed_pending:
                await self._async_refresh_for_feed()
            return
        changed = watched = False
        cursor = self._cursor
        seen = {cursor}
        try:
            for _ in range(FEED_MAX_PAGES):
                page = await self.api.get_changes(cursor)
                for change in page["data"]:
                    kind = change.get("type")
                    if kind not in _IGNORED_CHANGES:
                        changed = True
                    if kind in _WATCH_CHANGES:
                        watched = True
                cursor = page["next_cursor"]
                if not page["has_more"]:
                    break
                if cursor in seen:
                    # "more" without moving on: a fault on Refract's side; don't ask again every minute
                    raise RefractRequestError(200, "bad_response", "the changes cursor did not move")
                seen.add(cursor)
        except RefractSyncResetError:
            # the cursor can't be brought up to date: read everything again, with a new head
            self._cursor = None
            self._history_stale = True
            self._history_gen += 1
            self._feed_pending = True
            await self._async_refresh_for_feed()
            return
        except RefractRateLimitError as err:
            self._pause_feed(min(max(err.retry_after or 120, 60), 3600))
            return
        except RefractAuthError:
            return  # the next refresh reports it
        except RefractError as err:
            LOGGER.debug("Reading Refract's changes failed (%s); pausing the feed", type(err).__name__)
            self._pause_feed(FEED_PAUSE_MINUTES * 60)
            return
        self._cursor = cursor
        self._feed_active = True
        if watched:
            self._history_feed_stale = True
            self._history_gen += 1
        if changed or self._history_due():
            self._feed_pending = True
        if self._feed_pending:
            await self._async_refresh_for_feed()

    async def _async_probe_recovery(self) -> None:
        """After a failed update: one small request a minute, and a refresh as soon as Refract answers.

        Without this the entities stay unavailable until the next update interval (or Refract's
        Retry-After), however short the outage was. A rejected key is left to the re-authentication.
        """
        if not self._probe_allowed or self._refreshing or time.monotonic() < self._probe_paused_until:
            return
        try:
            await self.api.get_me()
        except RefractRateLimitError as err:
            self._probe_paused_until = time.monotonic() + min(max(err.retry_after or 60, 60), 3600)
            return
        except RefractScopeError:
            pass  # a key without the profile permission: Refract answered, which is all this asks
        except RefractError:
            return
        if self.last_update_success or self._refreshing:
            return  # a refresh got there first
        # a refresh this check starts that fails again makes it wait longer: 2, 4, 8, 15 minutes
        self._probe_failures += 1
        self._probe_paused_until = time.monotonic() + min(60 * 2**self._probe_failures, 900)
        LOGGER.debug("Refract answers again; refreshing now")
        await self.async_request_refresh()

    async def _async_refresh_for_feed(self) -> None:
        if time.monotonic() - self._last_refresh < FEED_REFRESH_GAP_SECONDS:
            return
        self._feed_pending = False
        await self.async_request_refresh()

    def _reload_if_granted(self, readable: set[str]) -> None:
        """The entities are made at setup from what the key may read. When an endpoint refused at setup
        answers later (the user turned the permission on in Refract), reload, so the new entities appear.
        A 403 is asked again at most hourly, so even a permission that comes and goes reloads at most
        once an hour."""
        if self._setup_readable is None:
            self._setup_readable = readable
        elif new := readable - self._setup_readable:
            LOGGER.info("The Refract key can now read %s; reloading to add the entities", ", ".join(sorted(new)))
            self._setup_readable = readable | self._setup_readable
            self.hass.config_entries.async_schedule_reload(self.config_entry.entry_id)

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
                translation_placeholders={"account": self.config_entry.title},
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, issue_id)

    async def _async_later_calendar(self, today: date) -> list[Any]:
        """The calendar windows after the first 31 days, up to a year ahead, read every few hours.

        Only "Upcoming games" and "Upcoming episodes" use them. A failure keeps what was read before (or nothing) and is not
        a failed update: the rest of the card doesn't depend on it.
        """
        now = time.monotonic()
        cached = self._later_calendar
        if cached is not None and cached[1] == today and now < cached[0]:
            return cached[2]
        windows: list[Any] = []
        try:
            for n in range(1, UPCOMING_GAME_WINDOWS):
                start = today + timedelta(days=CALENDAR_WINDOW_DAYS * n)
                windows.append(await self.api.get_calendar(start.isoformat(), 31))
        except RefractAuthError:
            raise
        except RefractError as err:
            LOGGER.debug("Reading the later calendar windows failed (%s); trying again later", type(err).__name__)
            old = cached[2] if cached is not None else []
            self._later_calendar = (now + LATER_CALENDAR_RETRY_MINUTES * 60, today, old)
            return old
        self._later_calendar = (now + LATER_CALENDAR_MINUTES * 60, today, windows)
        return windows

    async def _async_upcoming(self, library: list[dict[str, Any]], calendar: Any, readable: set[str], today: date) -> dict[str, Any]:
        """What is still to come: watchlist movies (release days from TMDB), and planned games and episodes (from the calendar)."""
        episodes: list[dict[str, Any]] | None = None
        new_seasons: list[dict[str, Any]] = []
        games: list[dict[str, Any]] | None = None
        if "calendar" in readable:
            payloads = [calendar, *await self._async_later_calendar(today)]
            covers: dict[str, str] = {}
            if self.steam:
                wanted = steam_lookups(payloads, today)
                await self.steam.async_lookup(wanted, today)
                covers = self.steam.covers([g["key"] for g in wanted])
            games = build_upcoming_games(payloads, today, covers)
            self._episode_lines = upcoming_episode_lines(payloads, today, dt_util.DEFAULT_TIME_ZONE, self._episode_lines)
            episodes, new_seasons = build_upcoming_episodes(self._episode_lines)
            listed = episodes + new_seasons
            wide: dict[int, str] = {}
            if self.tmdb:
                wide = await self.tmdb.async_backdrops([e["tmdb_id"] for e in listed if e["tmdb_id"] is not None], today)
            episodes, new_seasons = (
                [{**e, "backdrop": wide.get(e["tmdb_id"])} for e in part] for part in (episodes, new_seasons)
            )
        movies: list[dict[str, Any]] | None = None
        out_now: list[dict[str, Any]] = []
        if self.tmdb:
            releases = await self.tmdb.async_releases(upcoming_movie_ids(library), ALL_COUNTRIES, today)
            movies = build_upcoming_movies(library, releases, today, TMDB_IMAGE_BASE, backdrop_base=TMDB_BACKDROP_BASE)
            out_now = build_out_now_movies(library, releases, today, TMDB_IMAGE_BASE, TMDB_BACKDROP_BASE)
        return {"movies": movies, "out_now": out_now, "games": games, "episodes": episodes, "new_seasons": new_seasons}

    async def _async_update_data(self) -> dict[str, Any]:
        self._refreshing = True
        try:
            data = await self._async_read_all()
        finally:
            self._refreshing = False
        self._probe_allowed = False
        self._probe_failures = 0
        self._probe_paused_until = 0.0
        return data

    async def _async_read_all(self) -> dict[str, Any]:
        scopes: dict[str, bool] = {}
        readable: set[str] = set()  # the endpoints that answered (not a 403) in this refresh

        async def guard(scope: str, func, default, key: str):
            """Run a call; a 403 means the key simply lacks that permission (asked again in an hour).

            Remembered per endpoint (`key`), not per permission: a 403 on one endpoint must not hide
            the others that share its permission.
            """
            if time.monotonic() < self._denied.get(key, 0.0):
                scopes.setdefault(scope, False)
                return default
            try:
                result = await func()
            except RefractScopeError:
                scopes.setdefault(scope, False)
                self._denied[key] = time.monotonic() + SCOPE_RECHECK_MINUTES * 60
                return default
            scopes[scope] = True
            readable.add(key)
            self._denied.pop(key, None)
            return result

        self._feed_pending = False  # this refresh reads everything the feed reported so far
        await self._async_take_head()
        try:
            me = await guard(SCOPE_PROFILE, self.api.get_me, None, "me")
            library = await guard(SCOPE_LIBRARY, self.api.get_library, [], "library")
            today = dt_util.now().date()
            calendar = await guard(
                SCOPE_LIBRARY, lambda: self.api.get_calendar(today.isoformat(), 31), None, "calendar"
            )
            up_next = await guard(SCOPE_HISTORY, self.api.get_up_next, [], "up_next")
            stats = await guard(SCOPE_HISTORY, self.api.get_stats, {}, "stats")
            history = await self._async_history(bool(scopes.get(SCOPE_HISTORY)))
            upcoming_titles = await self._async_upcoming(library or [], calendar, readable, today)
        except RefractAuthError as err:
            self._probe_allowed = False
            raise ConfigEntryAuthFailed("Refract API key rejected") from err
        except RefractRateLimitError as err:
            # the minute check waits out Refract's Retry-After too, on every Home Assistant version
            self._probe_allowed = True
            self._probe_paused_until = max(
                self._probe_paused_until, time.monotonic() + min(max(err.retry_after or 60, 60), 3600)
            )
            raise _update_failed(err) from err
        except RefractError as err:
            # only an outage is checked every minute; an error answer (a 500, a body it can't read) would
            # just fail again, so that waits for the update interval as before
            self._probe_allowed = isinstance(err, RefractConnectionError)
            raise UpdateFailed(str(err)) from err
        self._report_permissions(scopes)
        self._reload_if_granted(readable)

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
        game_records = (history or {}).get("games") or []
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
            cutoff = (today - timedelta(days=400)).isoformat()
            recent = [
                (r["kind"], r["id"])
                for r in sorted(records, key=lambda r: r["day"], reverse=True)
                if r["id"] is not None and r["day"] >= cutoff
            ]
            wanted = list(dict.fromkeys(recent + [(c["kind"], c["id"]) for c in candidates]))
            profiles = await self.tmdb.async_profiles(
                wanted, prune=history is not None or not self.config_entry.options.get(CONF_FETCH_HISTORY, True)
            )
        try:
            if self.tmdb and library:
                top_picks = build_top_picks(
                    candidates,
                    profiles,
                    per_episode or per_item,
                    average_movie_minutes(flat) or per_item,
                    TMDB_IMAGE_BASE,
                )
            if records or game_records:
                # The wraps only change with the history, the TMDB details, the day or the averages:
                # built again only then (they are the heaviest part of a refresh)
                key = (
                    (history or {}).get("read"),
                    self.tmdb.profiles_version if self.tmdb else None,
                    len(profiles),
                    today,
                    per_episode or per_item,
                    average_movie_minutes(flat) or per_item,
                )
                if self._wraps_cache is not None and self._wraps_cache[0] == key:
                    wraps = self._wraps_cache[1]
                else:
                    wraps = build_wraps(
                        records,
                        profiles,
                        today,
                        per_episode or per_item,
                        average_movie_minutes(flat) or per_item,
                        TMDB_IMAGE_BASE,
                        games=game_records,
                    )
                    wraps["years"] = build_year_wraps(
                        records,
                        profiles,
                        today,
                        per_episode or per_item,
                        average_movie_minutes(flat) or per_item,
                        TMDB_IMAGE_BASE,
                        games=game_records,
                    )
                    self._wraps_cache = (key, wraps)
        except _SHAPE_ERRORS as err:
            # Cached TMDB data of an unexpected shape: drop it (it is fetched again) and go on without it
            LOGGER.warning("The cached TMDB details could not be used (%s); they are fetched again", type(err).__name__)
            if self.tmdb:
                self.tmdb.reset_profiles()
            top_picks = wraps = None
            self._wraps_cache = None

        self._last_refresh = time.monotonic()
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
            "upcoming_movies": upcoming_titles["movies"],
            "out_now_movies": upcoming_titles["out_now"],
            "upcoming_games": upcoming_titles["games"],
            "upcoming_episodes": upcoming_titles["episodes"],
            "new_seasons": upcoming_titles["new_seasons"],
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
