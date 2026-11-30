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

from .analytics import image_path, tmdb_movie_info, tmdb_profile, tmdb_tv_info, valid_details, valid_profile
from .api import RefractError, _read_json
from .const import (
    DOMAIN,
    LOGGER,
    MAX_RESPONSE_BYTES,
    TMDB_API_BASE,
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
        self._store: Store[dict[str, str]] = Store(hass, _STORE_VERSION, f"{DOMAIN}_posters")
        self._cache: dict[str, str] = {}
        self._details_store: Store[dict[str, dict[str, Any]]] = Store(hass, _STORE_VERSION, f"{DOMAIN}_tmdb_details")
        self._details: dict[str, dict[str, Any]] = {}
        self._profile_store: Store[dict[str, dict[str, Any]]] = Store(hass, _STORE_VERSION, f"{DOMAIN}_tmdb_profiles")
        self._profiles: dict[str, dict[str, Any]] = {}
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
                data={"entry_id": self._entry_id},
            )

    @property
    def rejected(self) -> bool:
        """Whether TMDB has refused the key since the integration started."""
        return self._disabled

    def reset_profiles(self) -> None:
        """Forget the cached profiles (they turned out unusable); they are fetched again, a few per refresh."""
        self._profiles = {}
        self._dirty.add("profiles")
        self._profile_store.async_delay_save(lambda: self._profiles, 10)

    def stats(self) -> dict[str, Any]:
        """What is cached, for the diagnostics."""
        return {
            "rejected": self._disabled,
            "posters": len(self._cache),
            "details": len(self._details),
            "profiles": len(self._profiles),
            "profiles_unknown_to_tmdb": sum(1 for p in self._profiles.values() if p.get("missing")),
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

    async def async_load(self) -> None:
        """Read the three cache files. A file that cannot be read, or an entry in it that does not
        have the shape this integration writes, is dropped and fetched again later."""
        posters = await self._load(self._store)
        self._cache = {
            k: v for k, v in posters.items()
            if isinstance(k, str) and _POSTER_KEY.match(k) and isinstance(v, str) and (v == "" or image_path(v))
        }
        details = await self._load(self._details_store)
        self._details = {k: v for k, v in details.items() if isinstance(k, str) and _DETAILS_KEY.match(k) and valid_details(v)}
        profiles = await self._load(self._profile_store)
        self._profiles = {k: v for k, v in profiles.items() if isinstance(k, str) and _PROFILE_KEY.match(k) and valid_profile(v)}
        dropped = (len(posters) - len(self._cache)) + (len(details) - len(self._details)) + (len(profiles) - len(self._profiles))
        if dropped:
            LOGGER.warning("%d unreadable entries were dropped from the TMDB cache; they are fetched again", dropped)

    @staticmethod
    async def _load(store: Store) -> dict[str, Any]:
        try:
            data = await store.async_load()
        except Exception as err:  # noqa: BLE001 - a broken cache file must never stop the integration
            LOGGER.warning("The TMDB cache file %s could not be read (%s); starting with an empty one", store.key, _reason(err))
            return {}
        return data if isinstance(data, dict) else {}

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
            self._dirty.add("posters")
            self._store.async_delay_save(lambda: self._cache, 10)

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

            await asyncio.gather(*(fetch(key, path) for key, path in todo))
            self._dirty.add("details")
            self._details_store.async_delay_save(lambda: self._details, 10)

        return {
            key: {k: v for k, v in self._details[key].items() if k in ("episodes", "runtime") and v is not None}
            for key, _ in wanted
            if key in self._details
        }

    async def async_profiles(self, wanted: list[tuple[str, int]]) -> dict[str, dict[str, Any]]:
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

            await asyncio.gather(*(fetch(*t) for t in todo))
            self._dirty.add("profiles")
            self._profile_store.async_delay_save(lambda: self._profiles, 10)

        return {
            f"{kind}:{i}": self._profiles[f"{kind}:{i}"]
            for kind, i in wanted
            if f"{kind}:{i}" in self._profiles
        }
