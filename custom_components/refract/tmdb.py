"""Optional poster lookup through TMDB.

Posters are only fetched when the user has added their own TMDB API key in the
integration options. Lookups are cached on disk so each show is asked for once.
"""

from __future__ import annotations

import asyncio
import re
import time
from datetime import date, timedelta
from typing import Any

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.storage import Store

from .analytics import as_date, image_path, tmdb_movie_info, tmdb_profile, tmdb_release_info, tmdb_tv_info, valid_details, valid_profile
from .api import RefractError, _read_json
from .const import (
    DOMAIN,
    LOGGER,
    MAX_RESPONSE_BYTES,
    TMDB_API_BASE,
    TMDB_BACKDROP_BASE,
    TMDB_IMAGE_BASE,
    USER_AGENT,
    tmdb_issue_id,
)
from .safe import KEY_MAX_LENGTH

_STORE_VERSION = 1
_LOOKUPS_PER_REFRESH = 15
# Episode counts and runtimes for "Still to finish". A show's count changes as episodes air, so it is
# looked up again after a few days; a movie's runtime doesn't change.
_DETAILS_PER_REFRESH = 80
_DETAILS_CONCURRENCY = 6
_SHOW_DETAILS_DAYS = 3
# Credits, genres and countries for "Most watched". A title is fetched once and kept: its credits
# hardly change, so it is only looked at again after a long time. The heaviest titles come first.
_PROFILES_PER_REFRESH = 100
_PROFILE_DAYS = 180
# Bumped when what a profile holds changes, so cached ones are fetched again.
_PROFILE_VERSION = 3
# A title TMDB fails to answer is asked for _TRIES times, then left alone for _RETRY_AFTER seconds.
_TRIES = 3
_RETRY_AFTER = 6 * 3600
# This many failures in one refresh (TMDB is down or unhappy) stop the run for _PAUSE seconds;
# so does a 429, for as long as TMDB says (at most an hour).
_RUN_FAILURES = 5
_PAUSE = 900
_MAX_PAUSE = 3600

# Release days of watchlist movies ("Upcoming movies"). They move, so a movie still to come is looked
# up again after a few days; one already out in every way stays as it is.
_RELEASES_PER_REFRESH = 100  # a whole watchlist in one update, like the details
_RELEASE_DAYS = 3
_BACKDROP_DAYS = 30  # a show's wide picture is looked up again after this
_NO_BACKDROP_DAYS = 3  # and sooner when TMDB had none yet
_REGION_RE = re.compile(r"^(?:[A-Z]{2}|\*)\Z")

_POSTER_KEY = re.compile(r"^\d{1,10}\Z")
_DETAILS_KEY = re.compile(r"^(?:tv|movie):\d{1,10}\Z")
_PROFILE_KEY = re.compile(r"^(?:show|movie):\d{1,10}\Z")


def _now() -> float:
    return time.monotonic()


def valid_key(api_key: Any) -> bool:
    """A TMDB v3 key or v4 token: one line of letters, digits, `-`, `_` and `.`, not absurdly long."""
    return isinstance(api_key, str) and 0 < len(api_key) <= KEY_MAX_LENGTH and re.fullmatch(r"[A-Za-z0-9._-]+", api_key) is not None


def _reason(err: BaseException) -> str:
    """What to log about a failed request: the kind of error only.

    aiohttp puts the whole request URL into some errors, and a v3 key is part of that URL.
    """
    return type(err).__name__


def _auth(api_key: str) -> tuple[dict[str, str], dict[str, str]]:
    """A v4 read-access token is a long JWT; a v3 key is a short hex string."""
    headers = {"Accept": "application/json", "User-Agent": USER_AGENT}
    if len(api_key) > 40:
        headers["Authorization"] = f"Bearer {api_key}"
        return headers, {}
    return headers, {"api_key": api_key}


async def async_validate_key(session: aiohttp.ClientSession, api_key: str) -> str | None:
    """None when the key works, otherwise an error code for the options form."""
    if not valid_key(api_key):
        return "invalid_tmdb_key"
    headers, params = _auth(api_key)
    try:
        async with session.get(
            f"{TMDB_API_BASE}/configuration",
            headers=headers,
            params=params,
            timeout=aiohttp.ClientTimeout(total=15),
            allow_redirects=False,
        ) as resp:
            if resp.status in (401, 403):
                return "invalid_tmdb_key"
            return None if resp.status == 200 else "tmdb_unreachable"
    except (aiohttp.ClientError, TimeoutError):
        return "tmdb_unreachable"


# Cache file names. Before 0.14.0 all accounts shared the names without the suffix; those files are read
# once as a starting point by an account that has none of its own yet.
_LEGACY_STORE = {"posters": f"{DOMAIN}_posters", "details": f"{DOMAIN}_tmdb_details", "profiles": f"{DOMAIN}_tmdb_profiles"}
# Profiles no longer asked for (titles gone from the library and the last 400 days) are dropped after this
_PROFILE_KEEP_DAYS = 60


# Kinds added after 0.14.0 have no shared file to start from
_NEW_STORE = {"releases": f"{DOMAIN}_tmdb_releases", "backdrops": f"{DOMAIN}_tmdb_backdrops"}


def store_key(kind: str, entry_id: str | None) -> str:
    """The cache file name of one kind (posters, details, profiles, releases, backdrops) for one account."""
    base = _LEGACY_STORE.get(kind) or _NEW_STORE[kind]
    return f"{base}_{entry_id}" if entry_id else base


async def async_remove_caches(hass: HomeAssistant, entry_id: str, last_entry: bool) -> None:
    """Delete an account's cache files (the account was removed), and the old shared ones with the last."""
    keys = [store_key(kind, entry_id) for kind in (*_LEGACY_STORE, *_NEW_STORE)]
    if last_entry:
        keys += list(_LEGACY_STORE.values())
    for key in keys:
        try:
            await Store(hass, _STORE_VERSION, key).async_remove()
        except Exception as err:  # noqa: BLE001 - a file that can't be removed must not block removing the account
            LOGGER.debug("Could not remove the cache file %s (%s)", key, _reason(err))


class TmdbClient:
    """Poster paths for shows, cached across restarts."""

    def __init__(
        self, hass: HomeAssistant, session: aiohttp.ClientSession, api_key: str, entry_id: str | None = None
    ) -> None:
        self._hass = hass
        self._entry_id = entry_id
        self._session = session
        self._api_key = api_key
        self._headers, self._params = _auth(api_key)
        self._dirty: set[str] = set()
        # one set of cache files per account: two accounts sharing them overwrote each other's
        self._store: Store[dict[str, str]] = Store(hass, _STORE_VERSION, store_key("posters", entry_id))
        self._cache: dict[str, str] = {}
        self._details_store: Store[dict[str, dict[str, Any]]] = Store(hass, _STORE_VERSION, store_key("details", entry_id))
        self._details: dict[str, dict[str, Any]] = {}
        self._profile_store: Store[dict[str, dict[str, Any]]] = Store(hass, _STORE_VERSION, store_key("profiles", entry_id))
        self._profiles: dict[str, dict[str, Any]] = {}
        self._releases_store: Store[dict[str, dict[str, Any]]] = Store(hass, _STORE_VERSION, store_key("releases", entry_id))
        self._releases: dict[str, dict[str, Any]] = {}
        self._backdrops_store: Store[dict[str, dict[str, str]]] = Store(hass, _STORE_VERSION, store_key("backdrops", entry_id))
        self._backdrops: dict[str, dict[str, str]] = {}
        self.profiles_version = 0  # goes up whenever a profile changes (the wraps are rebuilt then)
        self._pruned_on: date | None = None
        self._disabled = False
        self._failures: dict[str, tuple[int, float]] = {}  # title -> (failures, when it may be tried again)
        self._paused_until = 0.0
        self._run_failures = 0

    # -- keeping the number of requests down
    def _begin_run(self) -> None:
        self._run_failures = 0

    def _paused(self) -> bool:
        return self._disabled or _now() < self._paused_until

    def _pause(self, seconds: float) -> None:
        self._paused_until = max(self._paused_until, _now() + min(max(seconds, 1), _MAX_PAUSE))

    def _may_try(self, key: str) -> bool:
        count, until = self._failures.get(key, (0, 0.0))
        if count < _TRIES:
            return True
        if _now() >= until:
            self._failures.pop(key, None)
            return True
        return False

    def _failed(self, key: str) -> None:
        count, _ = self._failures.get(key, (0, 0.0))
        self._failures[key] = (count + 1, _now() + _RETRY_AFTER)
        self._run_failures += 1
        if self._run_failures >= _RUN_FAILURES:
            self._pause(_PAUSE)

    def _succeeded(self, key: str) -> None:
        self._failures.pop(key, None)

    @staticmethod
    def _retry_seconds(resp: aiohttp.ClientResponse) -> float:
        value = resp.headers.get("Retry-After", "")
        return float(value) if value.isascii() and value.isdigit() else float(_PAUSE)

    async def _get_json(self, path: str, params: dict[str, str], timeout: int) -> tuple[int, Any]:
        """(status, body) of a TMDB request; the body is only read for a 200. Never follows a redirect."""
        async with self._session.get(
            f"{TMDB_API_BASE}{path}",
            headers=self._headers,
            params=params,
            timeout=aiohttp.ClientTimeout(total=timeout),
            allow_redirects=False,
        ) as resp:
            if resp.status == 429:
                self._pause(self._retry_seconds(resp))
            if resp.status != 200:
                return resp.status, None
            return 200, await _read_json(resp, MAX_RESPONSE_BYTES)

    def _key_rejected(self, what: str) -> None:
        """TMDB said no to the key: turn it off, once, and tell the user with a repair."""
        if self._disabled:
            return
        self._disabled = True
        LOGGER.warning("TMDB rejected the API key; %s are turned off until it is fixed", what)
        if self._entry_id:
            ir.async_create_issue(
                self._hass,
                DOMAIN,
                tmdb_issue_id(self._entry_id),
                is_fixable=True,
                severity=ir.IssueSeverity.ERROR,
                translation_key="tmdb_key_rejected",
                translation_placeholders={"account": entry.title if (entry := self._hass.config_entries.async_get_entry(self._entry_id or "")) else "Refract"},
                data={"entry_id": self._entry_id},
            )

    @property
    def rejected(self) -> bool:
        """Whether TMDB has refused the key since the integration started."""
        return self._disabled

    def _save_later(self, kind: str) -> None:
        """Write one cache file in 10 s; the write clears its "changed" mark, so an unload doesn't repeat it."""
        store, data = {
            "posters": (self._store, lambda: self._cache),
            "details": (self._details_store, lambda: self._details),
            "profiles": (self._profile_store, lambda: self._profiles),
            "releases": (self._releases_store, lambda: self._releases),
            "backdrops": (self._backdrops_store, lambda: self._backdrops),
        }[kind]
        self._dirty.add(kind)

        def written():
            self._dirty.discard(kind)
            return data()

        store.async_delay_save(written, 10)

    def reset_profiles(self) -> None:
        """Forget the cached profiles (they turned out unusable); they are fetched again, a few per refresh."""
        self._profiles = {}
        self.profiles_version += 1
        self._save_later("profiles")

    def stats(self) -> dict[str, Any]:
        """What is cached, for the diagnostics."""
        return {
            "rejected": self._disabled,
            "posters": len(self._cache),
            "details": len(self._details),
            "profiles": len(self._profiles),
            "profiles_unknown_to_tmdb": sum(1 for p in self._profiles.values() if p.get("missing")),
            "releases": len(self._releases),
            "backdrops": sum(1 for b in self._backdrops.values() if b["backdrop"]),
        }

    async def async_flush(self) -> None:
        """Write what changed now: the integration is unloading, so a delayed save must not be left behind."""
        pending, self._dirty = self._dirty, set()
        if "posters" in pending:
            await self._store.async_save(self._cache)
        if "details" in pending:
            await self._details_store.async_save(self._details)
        if "profiles" in pending:
            await self._profile_store.async_save(self._profiles)
        if "releases" in pending:
            await self._releases_store.async_save(self._releases)
        if "backdrops" in pending:
            await self._backdrops_store.async_save(self._backdrops)

    async def async_load(self) -> None:
        """Read the cache files. A file that cannot be read, or an entry in it that does not
        have the shape this integration writes, is dropped and fetched again later."""
        posters = await self._load(self._store, "posters")
        self._cache = {
            k: v for k, v in posters.items()
            if isinstance(k, str) and _POSTER_KEY.match(k) and isinstance(v, str) and (v == "" or image_path(v))
        }
        details = await self._load(self._details_store, "details")
        self._details = {k: v for k, v in details.items() if isinstance(k, str) and _DETAILS_KEY.match(k) and valid_details(v)}
        profiles = await self._load(self._profile_store, "profiles")
        self._profiles = {k: v for k, v in profiles.items() if isinstance(k, str) and _PROFILE_KEY.match(k) and valid_profile(v)}
        releases = await self._load(self._releases_store, "releases")
        self._releases = {k: v for k, v in releases.items() if isinstance(k, str) and _DETAILS_KEY.match(k) and k.startswith("movie:") and _valid_release(v)}
        backdrops = await self._load(self._backdrops_store, "backdrops")
        self._backdrops = {k: v for k, v in backdrops.items() if isinstance(k, str) and _POSTER_KEY.match(k) and _valid_backdrop(v)}
        dropped = (
            (len(posters) - len(self._cache))
            + (len(details) - len(self._details))
            + (len(profiles) - len(self._profiles))
            + (len(releases) - len(self._releases))
            + (len(backdrops) - len(self._backdrops))
        )
        if dropped:
            LOGGER.warning("%d unreadable entries were dropped from the TMDB cache; they are fetched again", dropped)
        for kind in list(self._dirty):
            self._save_later(kind)  # a cache taken over from the shared file: write it under this account's name

    async def _load(self, store: Store, kind: str) -> dict[str, Any]:
        data = await self._read(store)
        if data is None and kind in _LEGACY_STORE and store.key != _LEGACY_STORE[kind]:
            # no file of this account's own yet: start from the one all accounts shared before 0.14.0
            data = await self._read(Store(self._hass, _STORE_VERSION, _LEGACY_STORE[kind]))
            if data:
                self._dirty.add(kind)  # written under the account's own name on the next save
        return data if isinstance(data, dict) else {}

    @staticmethod
    async def _read(store: Store) -> Any:
        try:
            return await store.async_load()
        except Exception as err:  # noqa: BLE001 - a broken cache file must never stop the integration
            LOGGER.warning("The TMDB cache file %s could not be read (%s); starting with an empty one", store.key, _reason(err))
            return {}

    def poster_url(self, tmdb_id: int | None) -> str | None:
        path = self._cache.get(str(tmdb_id)) if tmdb_id is not None else None
        return f"{TMDB_IMAGE_BASE}{path}" if path else None

    async def async_lookup(self, tmdb_ids: list[int]) -> None:
        """Fetch posters for ids we haven't asked about yet (a few per refresh)."""
        missing = [i for i in tmdb_ids if str(i) not in self._cache and self._may_try(f"poster:{i}")]
        if self._paused() or not missing:
            return
        self._begin_run()
        changed = False
        for tmdb_id in missing[:_LOOKUPS_PER_REFRESH]:
            if self._paused():
                break
            key = f"poster:{tmdb_id}"
            try:
                status, body = await self._get_json(f"/tv/{tmdb_id}", self._params, 15)
            except (aiohttp.ClientError, TimeoutError, RefractError) as err:
                LOGGER.debug("TMDB lookup for %s failed: %s", tmdb_id, _reason(err))
                self._failed(key)
                continue
            if status in (401, 403):
                self._key_rejected("posters")
                break
            if status == 429:
                break
            if status == 404:
                self._cache[str(tmdb_id)] = ""
                changed = True
                continue
            if status != 200 or not isinstance(body, dict):
                self._failed(key)
                continue
            self._succeeded(key)
            self._cache[str(tmdb_id)] = image_path(body.get("poster_path")) or ""
            changed = True
        if changed:
            self._save_later("posters")

    async def async_backdrops(self, show_ids: list[int], today: date) -> dict[int, str]:
        """The wide picture (a full address) of shows with episodes to come, cached on disk.

        Shows no longer asked for are dropped; one that can't be looked up keeps what it had.
        """
        wanted = list(dict.fromkeys(show_ids))
        keep = {str(i) for i in wanted}

        def fresh(tmdb_id: int) -> bool:
            entry = self._backdrops.get(str(tmdb_id))
            if entry is None or (day := as_date(entry["day"])) is None:
                return False
            return day + timedelta(days=_BACKDROP_DAYS if entry["backdrop"] else _NO_BACKDROP_DAYS) > today

        changed = False
        for key in [k for k in self._backdrops if k not in keep]:
            del self._backdrops[key]
            changed = True
        todo = [i for i in wanted if not fresh(i) and self._may_try(f"backdrop:{i}")]
        if todo and not self._paused():
            self._begin_run()
            gate = asyncio.Semaphore(_DETAILS_CONCURRENCY)

            async def fetch(tmdb_id: int) -> None:
                nonlocal changed
                async with gate:
                    if self._paused():
                        return
                    try:
                        status, body = await self._get_json(f"/tv/{tmdb_id}", self._params, 15)
                    except (aiohttp.ClientError, TimeoutError, RefractError) as err:
                        LOGGER.debug("TMDB picture lookup for %s failed: %s", tmdb_id, _reason(err))
                        self._failed(f"backdrop:{tmdb_id}")
                        return
                if status in (401, 403):
                    self._key_rejected("posters")
                    return
                if status != 404 and (status != 200 or not isinstance(body, dict)):
                    if status != 429:
                        self._failed(f"backdrop:{tmdb_id}")
                    return
                self._succeeded(f"backdrop:{tmdb_id}")
                path = image_path(body.get("backdrop_path")) if status == 200 else None
                self._backdrops[str(tmdb_id)] = {"backdrop": path or "", "day": today.isoformat()}
                changed = True

            await asyncio.gather(*(fetch(i) for i in todo))
        if changed:
            self._save_later("backdrops")
        return {
            i: f"{TMDB_BACKDROP_BASE}{entry['backdrop']}"
            for i in wanted
            if (entry := self._backdrops.get(str(i))) and entry["backdrop"]
        }

    async def async_details(self, show_ids: list[int], movie_ids: list[int]) -> dict[str, dict[str, Any]]:
        """Episodes aired and runtimes for `tv:<id>` / `movie:<id>`, cached on disk.

        Whatever is missing or out of date is fetched now (a bounded number per refresh); anything
        that can't be fetched keeps its last known value, or is left out.
        """
        wanted = [(f"tv:{i}", f"/tv/{i}") for i in show_ids] + [(f"movie:{i}", f"/movie/{i}") for i in movie_ids]
        today = date.today()

        def fresh(key: str) -> bool:
            entry = self._details.get(key)
            if entry is None:
                return False
            if key.startswith("movie:"):
                return True
            try:
                return date.fromisoformat(entry.get("day", "")) + timedelta(days=_SHOW_DETAILS_DAYS) > today
            except ValueError:
                return False

        todo = [w for w in wanted if not fresh(w[0]) and self._may_try(w[0])][:_DETAILS_PER_REFRESH]
        if todo and not self._paused():
            self._begin_run()
            gate = asyncio.Semaphore(_DETAILS_CONCURRENCY)

            async def fetch(key: str, path: str) -> None:
                async with gate:
                    if self._paused():
                        return
                    try:
                        status, body = await self._get_json(path, self._params, 15)
                    except (aiohttp.ClientError, TimeoutError, RefractError) as err:
                        LOGGER.debug("TMDB lookup %s failed: %s", path, _reason(err))
                        self._failed(key)
                        return
                if status in (401, 403):
                    self._key_rejected("posters and runtimes")
                    return
                if status == 404:
                    self._details[key] = {"day": today.isoformat()}
                    return
                if status != 200 or not isinstance(body, dict):
                    if status != 429:
                        self._failed(key)
                    return
                try:
                    info = tmdb_tv_info(body) if key.startswith("tv:") else tmdb_movie_info(body)
                except (TypeError, ValueError, AttributeError, KeyError):
                    self._failed(key)
                    return
                self._succeeded(key)
                self._details[key] = {**(info or {}), "day": today.isoformat()}

            before = dict(self._details)
            await asyncio.gather(*(fetch(key, path) for key, path in todo))
            if self._details != before:
                self._save_later("details")

        return {
            key: {k: v for k, v in self._details[key].items() if k in ("episodes", "runtime") and v is not None}
            for key, _ in wanted
            if key in self._details
        }

    async def async_releases(self, movie_ids: list[int], region: str, today: date) -> dict[str, dict[str, Any]]:
        # `region`: "*" (the first release anywhere, what the integration uses) or a country code
        """Release days (`movie:<id>`, see `tmdb_release_info`) of watchlist movies, cached on disk.

        A movie still to come in some way is looked up again after _RELEASE_DAYS days, and at once when
        `region` changes (entries from 0.15.0 test builds were per country); one that is out everywhere is kept. Movies no longer asked for are dropped.
        """
        region = region if _REGION_RE.match(region or "") else "*"
        wanted = [f"movie:{i}" for i in movie_ids]

        def fresh(key: str) -> bool:
            entry = self._releases.get(key)
            if entry is None or entry.get("region") != region or "backdrop" not in entry:
                return False
            days = [d for k in ("primary", "theatrical", "digital") if (d := as_date(entry.get(k))) is not None]
            if days and all(d < today for d in days):
                return True
            try:
                return date.fromisoformat(entry.get("day", "")) + timedelta(days=_RELEASE_DAYS) > today
            except ValueError:
                return False

        changed = False
        if stale := [k for k in self._releases if k not in wanted]:
            for key in stale:
                del self._releases[key]
            changed = True
        todo = [k for k in wanted if not fresh(k) and self._may_try(f"release:{k}")][:_RELEASES_PER_REFRESH]
        if todo and not self._paused():
            self._begin_run()
            gate = asyncio.Semaphore(_DETAILS_CONCURRENCY)
            params = {**self._params, "append_to_response": "release_dates"}

            async def fetch(key: str) -> None:
                nonlocal changed
                path = f"/movie/{key.split(':', 1)[1]}"
                async with gate:
                    if self._paused():
                        return
                    try:
                        status, body = await self._get_json(path, params, 15)
                    except (aiohttp.ClientError, TimeoutError, RefractError) as err:
                        LOGGER.debug("TMDB release lookup %s failed: %s", path, _reason(err))
                        self._failed(f"release:{key}")
                        return
                if status in (401, 403):
                    self._key_rejected("posters and release dates")
                    return
                if status == 404:
                    self._releases[key] = {"day": today.isoformat(), "region": region, "primary": None, "theatrical": None, "digital": None, "poster": "", "backdrop": ""}
                    changed = True
                    return
                if status != 200 or not isinstance(body, dict):
                    if status != 429:
                        self._failed(f"release:{key}")
                    return
                try:
                    info = tmdb_release_info(body, region)
                except (TypeError, ValueError, AttributeError, KeyError):
                    info = None
                if info is None:
                    self._failed(f"release:{key}")
                    return
                self._succeeded(f"release:{key}")
                self._releases[key] = {**info, "day": today.isoformat()}
                changed = True

            await asyncio.gather(*(fetch(key) for key in todo))
        if changed:
            self._save_later("releases")
        return {key: self._releases[key] for key in wanted if key in self._releases}

    def _prune_profiles(self, wanted: list[tuple[str, int]], today: date) -> None:
        """Once a day: drop profiles not asked for any more and not refreshed for _PROFILE_KEEP_DAYS."""
        if self._pruned_on == today:
            return
        self._pruned_on = today
        keep = {f"{kind}:{i}" for kind, i in wanted}
        cutoff = (today - timedelta(days=_PROFILE_KEEP_DAYS)).isoformat()
        old = [k for k, v in self._profiles.items() if k not in keep and str(v.get("day", "")) < cutoff]
        if old:
            for key in old:
                del self._profiles[key]
            self.profiles_version += 1
            self._save_later("profiles")

    async def async_profiles(self, wanted: list[tuple[str, int]], prune: bool = True) -> dict[str, dict[str, Any]]:
        """Credits, genres, countries and years for `(kind, tmdb id)` pairs, cached on disk.

        `kind` is `movie` or `show`; results are keyed `movie:<id>` / `show:<id>`. Whatever is
        missing or very old is fetched now, a bounded number per refresh and in the order given
        (so put the most watched titles first); anything that can't be fetched keeps its last
        value, or is left out until a later refresh.
        """
        today = date.today()

        def fresh(key: str) -> bool:
            entry = self._profiles.get(key)
            if entry is None or entry.get("v") != _PROFILE_VERSION:
                return False
            try:
                return date.fromisoformat(entry.get("day", "")) + timedelta(days=_PROFILE_DAYS) > today
            except ValueError:
                return False

        todo = [
            (f"{kind}:{i}", kind, i)
            for kind, i in wanted
            if not fresh(f"{kind}:{i}") and self._may_try(f"{kind}:{i}")
        ][:_PROFILES_PER_REFRESH]
        if todo and not self._paused():
            self._begin_run()
            gate = asyncio.Semaphore(_DETAILS_CONCURRENCY)

            async def fetch(key: str, kind: str, tmdb_id: int) -> None:
                path = f"/movie/{tmdb_id}" if kind == "movie" else f"/tv/{tmdb_id}"
                extra = {"append_to_response": "credits" if kind == "movie" else "aggregate_credits"}
                async with gate:
                    if self._paused():
                        return
                    try:
                        status, body = await self._get_json(path, {**self._params, **extra}, 20)
                    except (aiohttp.ClientError, TimeoutError, RefractError) as err:
                        LOGGER.debug("TMDB lookup %s failed: %s", path, _reason(err))
                        self._failed(f"{kind}:{tmdb_id}")
                        return
                if status in (401, 403):
                    self._key_rejected("posters, runtimes and most watched")
                    return
                if status == 404:
                    self._profiles[key] = {"missing": True, "v": _PROFILE_VERSION, "day": today.isoformat()}
                    return
                if status != 200 or not isinstance(body, dict):
                    if status != 429:
                        self._failed(f"{kind}:{tmdb_id}")
                    return
                try:
                    profile = tmdb_profile(body, kind)
                except (TypeError, ValueError, AttributeError, KeyError):
                    profile = None
                if profile is None:
                    self._failed(f"{kind}:{tmdb_id}")
                    return
                self._succeeded(f"{kind}:{tmdb_id}")
                self._profiles[key] = {**profile, "v": _PROFILE_VERSION, "day": today.isoformat()}

            before = dict(self._profiles)
            await asyncio.gather(*(fetch(*t) for t in todo))
            if self._profiles != before:
                self.profiles_version += 1
                self._save_later("profiles")
        if prune:  # only with the full list of what is wanted (the history read); else a later refresh does it
            self._prune_profiles(wanted, today)

        return {
            f"{kind}:{i}": self._profiles[f"{kind}:{i}"]
            for kind, i in wanted
            if f"{kind}:{i}" in self._profiles
        }


def _valid_backdrop(value: Any) -> bool:
    """A cached entry of the shape async_backdrops writes."""
    if not isinstance(value, dict) or not isinstance(value.get("day"), str) or as_date(value["day"]) is None:
        return False
    path = value.get("backdrop")
    return isinstance(path, str) and (path == "" or image_path(path) is not None)


def _valid_release(value: Any) -> bool:
    """A cached release entry of the shape async_releases writes."""
    if not isinstance(value, dict) or not isinstance(value.get("day"), str) or not isinstance(value.get("region"), str):
        return False
    for key in ("primary", "theatrical", "digital"):
        day = value.get(key)
        if day is not None and (not isinstance(day, str) or as_date(day) is None or len(day) != 10):
            return False
    poster = value.get("poster")
    backdrop = value.get("backdrop", "")  # missing in entries from before the wide pictures: asked again
    return all(isinstance(p, str) and (p == "" or image_path(p) is not None) for p in (poster, backdrop))
