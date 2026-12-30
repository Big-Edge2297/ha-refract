"""Cover art for upcoming games from the Steam store.

Refract gives a planned game's title and release day but no picture. This looks the game up on the
Steam store by its title, keeps a match only when the name is the same and the release year agrees,
and takes the portrait library cover from the store's asset list. Both requests are the ones Steam's
own store pages make; neither needs a key. Answers are cached on disk for each account, so a game is
looked up once a month (once a week while no match was found). Anything unexpected, a game that
isn't on Steam included, simply leaves the card's gamepad icon in place.
"""

from __future__ import annotations

import json
import re
import time
import unicodedata
from datetime import date, datetime, timedelta, timezone
from typing import Any

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .api import RefractError, _read_json
from .const import DOMAIN, LOGGER, USER_AGENT

STEAM_SEARCH_URL = "https://store.steampowered.com/api/storesearch/"
STEAM_ITEMS_URL = "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/"
STEAM_ASSET_BASE = "https://shared.akamai.steamstatic.com/store_item_assets/"

_STORE_VERSION = 1
_MAX_BYTES = 1_000_000
_TIMEOUT = 15
_LOOKUPS_PER_REFRESH = 4
_CANDIDATES = 5
_HIT_DAYS = 30  # a cover is looked up again after this long (it may have changed)
_MISS_DAYS = 7  # a game without a match is tried again after this long (its store page may be new)
_PAUSE = 3600  # after Steam refuses, limits or fails: no requests for an hour

_KEY_RE = re.compile(r"^game:(?:[A-Za-z0-9_-]{1,64}|\?:.{1,120})\Z", re.S)
# What the store's asset list may hold: steam/apps/<appid>/${FILENAME} with an optional ?t=<number>,
# and a file name, perhaps in a 40-hex folder. Anything else is ignored, so a cover URL can only ever
# point at a Steam image.
_FORMAT_RE = re.compile(r"^steam/apps/(\d{1,10})/\$\{FILENAME\}(\?t=\d{1,12})?\Z")
_FILE_RE = re.compile(r"^(?:[0-9a-f]{40}/)?[A-Za-z0-9_]{1,80}\.(?:jpg|png|webp)\Z")
COVER_RE = re.compile(
    r"^https://shared\.akamai\.steamstatic\.com/store_item_assets/steam/apps/\d{1,10}/"
    r"(?:[0-9a-f]{40}/)?[A-Za-z0-9_]{1,80}\.(?:jpg|png|webp)(?:\?t=\d{1,12})?\Z"
)


def store_key(entry_id: str) -> str:
    return f"{DOMAIN}_steam_covers_{entry_id}"


async def async_remove_cache(hass: HomeAssistant, entry_id: str) -> None:
    try:
        await Store(hass, _STORE_VERSION, store_key(entry_id)).async_remove()
    except Exception as err:  # noqa: BLE001 - must not block removing the account
        LOGGER.debug("Could not remove the Steam cover cache (%s)", type(err).__name__)


def normalize(title: Any) -> str:
    """A title for comparing: accents, case, ™/®/©, punctuation and spacing don't count."""
    if not isinstance(title, str):
        return ""
    text = unicodedata.normalize("NFKD", re.sub(r"[™®©]", "", title))  # before NFKD, which spells ™ as "TM"
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.casefold().replace("&", " and ")
    return " ".join(re.sub(r"[^0-9a-z]+", " ", text).split())


def cover_url(appid: int, assets: Any) -> str | None:
    """The portrait library cover from a store item's `assets`, or None."""
    if not isinstance(assets, dict):
        return None
    fmt = assets.get("asset_url_format")
    match = _FORMAT_RE.match(fmt) if isinstance(fmt, str) else None
    if match is None or int(match.group(1)) != appid:
        return None
    for name in ("library_capsule", "library_capsule_2x"):
        file = assets.get(name)
        if isinstance(file, str) and _FILE_RE.match(file):
            url = STEAM_ASSET_BASE + fmt.replace("${FILENAME}", file)
            return url if COVER_RE.match(url) else None
    return None


def _release_year(item: dict[str, Any]) -> int | None:
    release = item.get("release")
    stamp = release.get("steam_release_date") if isinstance(release, dict) else None
    if isinstance(stamp, bool) or not isinstance(stamp, int) or stamp <= 0:
        return None
    try:
        return datetime.fromtimestamp(stamp, tz=timezone.utc).year
    except (OverflowError, OSError, ValueError):
        return None


def pick_match(candidates: list[int], items: Any, year: int | None) -> tuple[int, str] | None:
    """The store item that is the game: one of the candidates (same name), released within a year of
    Refract's date when the store knows the date, the closest year first. (appid, cover) or None."""
    best: tuple[int, int, str] | None = None  # (distance, appid, cover)
    for item in items if isinstance(items, list) else []:
        if not isinstance(item, dict):
            continue
        appid = item.get("appid")
        if isinstance(appid, bool) or not isinstance(appid, int) or appid not in candidates:
            continue
        cover = cover_url(appid, item.get("assets"))
        if cover is None:
            continue
        found = _release_year(item)
        if year is not None and found is not None and abs(found - year) > 1:
            continue  # a game of the same name from another time (an original, a remake)
        distance = abs(found - year) if year is not None and found is not None else 1
        rank = (distance, candidates.index(appid))
        if best is None or rank < (best[0], candidates.index(best[1])):
            best = (distance, appid, cover)
    return (best[1], best[2]) if best else None


class SteamCovers:
    """Steam covers of upcoming games, by Refract game key, cached across restarts."""

    def __init__(self, hass: HomeAssistant, session: aiohttp.ClientSession, entry_id: str) -> None:
        self._session = session
        self._store: Store[dict[str, dict[str, Any]]] = Store(hass, _STORE_VERSION, store_key(entry_id))
        self._cache: dict[str, dict[str, Any]] = {}
        self._dirty = False
        self._paused_until = 0.0

    async def async_load(self) -> None:
        try:
            data = await self._store.async_load()
        except Exception as err:  # noqa: BLE001 - a broken cache file must never stop the integration
            LOGGER.warning("The Steam cover cache could not be read (%s); starting with an empty one", type(err).__name__)
            data = None
        self._cache = {
            k: v
            for k, v in (data.items() if isinstance(data, dict) else [])
            if isinstance(k, str) and _KEY_RE.match(k) and self._valid(v)
        }

    @staticmethod
    def _valid(value: Any) -> bool:
        if not isinstance(value, dict) or not isinstance(value.get("day"), str):
            return False
        try:
            date.fromisoformat(value["day"])
        except ValueError:
            return False
        cover = value.get("cover")
        return cover is None or (isinstance(cover, str) and COVER_RE.match(cover) is not None)

    async def async_flush(self) -> None:
        if self._dirty:
            self._dirty = False
            await self._store.async_save(self._cache)

    def _save_later(self) -> None:
        self._dirty = True

        def written():
            self._dirty = False
            return self._cache

        self._store.async_delay_save(written, 10)

    def covers(self, keys: list[str]) -> dict[str, str]:
        return {k: c for k in keys if (c := (self._cache.get(k) or {}).get("cover"))}

    def stats(self) -> dict[str, Any]:
        return {
            "looked_up": len(self._cache),
            "found": sum(1 for v in self._cache.values() if v.get("cover")),
            "paused": time.monotonic() < self._paused_until,
        }

    def _due(self, key: str, today: date) -> bool:
        entry = self._cache.get(key)
        if entry is None:
            return True
        days = _HIT_DAYS if entry.get("cover") else _MISS_DAYS
        return date.fromisoformat(entry["day"]) + timedelta(days=days) <= today

    def _pause(self) -> None:
        self._paused_until = time.monotonic() + _PAUSE

    async def _get(self, url: str, params: dict[str, str]) -> Any:
        """The JSON answer, or None after pausing (Steam refused, limited or failed)."""
        try:
            async with self._session.get(
                url,
                params=params,
                headers={"Accept": "application/json", "User-Agent": USER_AGENT},
                timeout=aiohttp.ClientTimeout(total=_TIMEOUT),
                allow_redirects=False,
            ) as resp:
                if resp.status != 200:
                    LOGGER.debug("Steam answered %s; covers wait an hour", resp.status)
                    self._pause()
                    return None
                return await _read_json(resp, _MAX_BYTES)
        except (aiohttp.ClientError, TimeoutError, RefractError, ValueError) as err:
            LOGGER.debug("A Steam cover lookup failed (%s); covers wait an hour", type(err).__name__)
            self._pause()
            return None

    async def async_lookup(self, games: list[dict[str, Any]], today: date) -> None:
        """Look up the games that are due (a few per refresh), soonest release first."""
        if time.monotonic() < self._paused_until:
            return
        todo = [g for g in games if _KEY_RE.match(g["key"]) and self._due(g["key"], today)][:_LOOKUPS_PER_REFRESH]
        for game in todo:
            if time.monotonic() < self._paused_until:
                break
            result = await self._lookup(game)
            if result is False:
                break  # paused: try again later, nothing is recorded
            self._cache[game["key"]] = {"day": today.isoformat(), "cover": result[1] if result else None}
            self._save_later()
        # forget games that are no longer coming up
        wanted = {g["key"] for g in games}
        if stale := [k for k in self._cache if k not in wanted]:
            for k in stale:
                del self._cache[k]
            self._save_later()

    async def _lookup(self, game: dict[str, Any]) -> tuple[int, str] | None | bool:
        """(appid, cover), None when Steam has no such game, False when Steam couldn't be asked."""
        names = {normalize(t) for t in game["titles"]} - {""}
        if not names:
            return None
        candidates: list[int] = []
        for title in game["titles"]:
            body = await self._get(STEAM_SEARCH_URL, {"term": title[:120], "l": "english", "cc": "US"})
            if body is None:
                return False
            items = body.get("items") if isinstance(body, dict) else None
            for item in items if isinstance(items, list) else []:
                if not isinstance(item, dict) or normalize(item.get("name")) not in names:
                    continue
                appid = item.get("id")
                if isinstance(appid, int) and not isinstance(appid, bool) and 0 < appid < 10**10 and appid not in candidates:
                    candidates.append(appid)
            if candidates:
                break
        candidates = candidates[:_CANDIDATES]
        if not candidates:
            return None
        request = {
            "ids": [{"appid": a} for a in candidates],
            "context": {"language": "english", "country_code": "US"},
            "data_request": {"include_assets": True, "include_release": True},
        }
        body = await self._get(STEAM_ITEMS_URL, {"input_json": json.dumps(request, separators=(",", ":"))})
        if body is None:
            return False
        response = body.get("response") if isinstance(body, dict) else None
        items = response.get("store_items") if isinstance(response, dict) else None
        return pick_match(candidates, items, game.get("year"))
