"""Async client for the Refract API (https://getrefract.app/developers)."""

from __future__ import annotations

import asyncio
import json
from time import monotonic
import re
from collections import OrderedDict, deque
from typing import Any
from urllib.parse import quote

import aiohttp

from .const import (
    API_BASE,
    ERROR_BODY_BYTES,
    ETAG_CACHE_SIZE,
    HISTORY_MAX_PAGES,
    LOGGER,
    PAGE_BUDGET,
    PAGE_WINDOW_SECONDS,
    MAX_PAGES,
    MAX_RESPONSE_BYTES,
    REQUEST_TIMEOUT,
    RETRY_DELAY_SECONDS,
    USER_AGENT,
)
from .safe import clean_text, valid_imdb_id, valid_numeric_id, valid_refract_id


class RefractError(Exception):
    """Base error."""


class RefractConnectionError(RefractError):
    """Could not reach Refract."""


class RefractAuthError(RefractError):
    """Key missing, expired or revoked (401)."""


class RefractScopeError(RefractError):
    """Key lacks the permission for this call (403)."""


class RefractRateLimitError(RefractError):
    """Too many requests (429)."""

    def __init__(self, retry_after: int | None) -> None:
        super().__init__(f"Rate limited, retry in {retry_after or '?'}s")
        self.retry_after = retry_after


class RefractRequestError(RefractError):
    """Any other API error, with the problem-details code when present.

    The text is cut to one short line: it comes from the server and ends up in logs.
    """

    def __init__(self, status: int, code: str | None, detail: str | None) -> None:
        super().__init__(clean_text(detail or code or f"HTTP {status}"))
        self.status = status
        self.code = code


class RefractSyncResetError(RefractRequestError):
    """The changes cursor can't be brought up to date (410 SYNC_RESET_REQUIRED): read everything again."""


class RefractInvalidIdError(RefractRequestError):
    """An id that is not in the shape the service uses; nothing was sent."""

    def __init__(self, what: str) -> None:
        super().__init__(0, "invalid_id", f"Not a valid {what}")


CURSOR_RE = re.compile(r"^[A-Za-z0-9_-]{1,200}\Z")


def _cursor(value: Any) -> str:
    if isinstance(value, str) and CURSOR_RE.match(value):
        return value
    raise RefractRequestError(200, "bad_response", "Refract sent a changes cursor in an unexpected form")


def _no_constant(name: str) -> Any:
    raise ValueError(f"{name} is not valid JSON")


async def _read_json(resp: aiohttp.ClientResponse, limit: int) -> Any:
    """The JSON body, read in pieces so a huge answer is stopped at `limit` bytes.

    Raises RefractRequestError when the body is too large or is not JSON (NaN and Infinity count
    as not JSON). An empty body is None.
    """
    declared = resp.headers.get("Content-Length", "")
    if declared.isdigit() and int(declared) > limit:
        raise RefractRequestError(resp.status, "too_large", "Refract sent a larger answer than expected")
    chunks: list[bytes] = []
    size = 0
    async for chunk in resp.content.iter_chunked(65536):
        size += len(chunk)
        if size > limit:
            raise RefractRequestError(resp.status, "too_large", "Refract sent a larger answer than expected")
        chunks.append(chunk)
    if not size:
        return None
    try:
        return json.loads(b"".join(chunks), parse_constant=_no_constant)
    except (ValueError, RecursionError) as err:
        raise RefractRequestError(resp.status, "bad_response", "Refract sent an answer that could not be read") from err


def _as_dict(value: Any, what: str) -> dict[str, Any]:
    """A JSON object (nothing counts as an empty one); anything else is an unexpected answer."""
    if value is None:
        return {}
    if isinstance(value, dict):
        return value
    raise RefractRequestError(200, "bad_response", f"Refract sent {what} in an unexpected form")


def _scalar_ids(ids: Any) -> dict[str, Any]:
    """The `ids` of an item with only text and whole-number values left."""
    if not isinstance(ids, dict):
        return {}
    return {
        k: v
        for k, v in ids.items()
        if isinstance(k, str) and isinstance(v, (str, int)) and not isinstance(v, bool)
    }


def _clean_item(item: dict[str, Any]) -> dict[str, Any]:
    """A library or history entry whose well-known fields have the type the integration expects."""
    out = dict(item)
    for key in ("title", "status", "type", "show_title"):
        if key in out and not isinstance(out[key], str):
            del out[key]
    if "ids" in out:
        out["ids"] = _scalar_ids(out["ids"])
    progress = out.get("progress")
    if "progress" in out and not isinstance(progress, dict):
        del out["progress"]  # read as a block of fields everywhere: a number or a list here would break setup
    elif isinstance(progress, dict) and "last_watched" in progress and not isinstance(progress["last_watched"], dict):
        out["progress"] = {k: v for k, v in progress.items() if k != "last_watched"}
    show = out.get("show")
    if "show" in out and not isinstance(show, dict):
        del out["show"]
    elif isinstance(show, dict):
        show = dict(show)
        for key in ("title", "name"):
            if key in show and not isinstance(show[key], str):
                del show[key]
        show["ids"] = _scalar_ids(show.get("ids"))
        out["show"] = show
    return out


class RefractApiClient:
    """Thin wrapper around the Refract REST API."""

    def __init__(self, session: aiohttp.ClientSession, api_key: str) -> None:
        self._session = session
        self._api_key = api_key
        # The newest few answers only: a calendar request for every date range would otherwise pile up
        self._etag_cache: OrderedDict[tuple, tuple[str, Any]] = OrderedDict()
        self._cut_logged: set[str] = set()
        self._page_times: deque[float] = deque()

    # ------------------------------------------------------------------ core
    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
        use_etag: bool = False,
    ) -> Any:
        hdrs = {
            "Authorization": f"Bearer {self._api_key}",
            "Accept": "application/json",
            "User-Agent": USER_AGENT,
        }
        if headers:
            hdrs.update(headers)

        cache_key = None
        cached = None
        if use_etag and method == "GET":
            cache_key = (path, tuple(sorted((params or {}).items())))
            cached = self._etag_cache.get(cache_key)
            if cached:
                self._etag_cache.move_to_end(cache_key)
                hdrs["If-None-Match"] = cached[0]

        # A read that times out or loses its connection is tried once more after a short wait: one slow
        # answer should not fail a whole refresh. Writes are never repeated (they may have gone through).
        attempts = 2 if method == "GET" else 1
        for attempt in range(1, attempts + 1):
            try:
                async with asyncio.timeout(REQUEST_TIMEOUT):
                    # No redirects: the key goes to getrefract.app and nowhere else, and an answer from
                    # another host is never read as Refract's
                    async with self._session.request(
                        method, f"{API_BASE}{path}", params=params, json=json, headers=hdrs, allow_redirects=False
                    ) as resp:
                        if resp.status == 304 and cached:
                            return cached[1]
                        if resp.status == 204:
                            return None
                        if 300 <= resp.status < 400:
                            raise RefractRequestError(resp.status, "redirect", "Refract answered with a redirect, which is not followed")
                        if resp.status < 400:
                            data = await _read_json(resp, MAX_RESPONSE_BYTES)
                            etag = resp.headers.get("ETag")
                            if cache_key and etag:
                                self._etag_cache[cache_key] = (etag, data)
                                self._etag_cache.move_to_end(cache_key)
                                while len(self._etag_cache) > ETAG_CACHE_SIZE:
                                    self._etag_cache.popitem(last=False)
                            return data
                        await self._raise_for_error(resp)
            except (aiohttp.ClientConnectionError, aiohttp.ClientPayloadError, TimeoutError) as err:
                failure, transient = type(err).__name__, True
            except (aiohttp.ClientError, ValueError) as err:
                failure, transient = type(err).__name__, False
            if transient and attempt < attempts:
                # outside the except block, so the wait carries no trace of the aiohttp error
                LOGGER.debug("Refract did not answer (%s), trying once more", failure)
                await asyncio.sleep(RETRY_DELAY_SECONDS)
                continue
            # Only the kind of error, and no chained cause: aiohttp's own text can carry the whole
            # request URL, and a logged traceback would print it
            raise RefractConnectionError(f"Cannot reach Refract ({failure})") from None
        raise AssertionError("unreachable")  # pragma: no cover

    @staticmethod
    async def _raise_for_error(resp: aiohttp.ClientResponse) -> None:
        code = detail = None
        try:
            body = await _read_json(resp, ERROR_BODY_BYTES)
            if isinstance(body, dict):
                code = body.get("code") if isinstance(body.get("code"), str) else None
                text = body.get("detail") or body.get("title")
                detail = text if isinstance(text, str) else None
        except (aiohttp.ClientError, RefractError):
            pass

        if resp.status == 401:
            raise RefractAuthError(clean_text(detail or "Invalid API key"))
        if resp.status == 403:
            raise RefractScopeError(clean_text(detail or "Missing permission"))
        if resp.status == 429:
            retry = resp.headers.get("Retry-After", "")
            raise RefractRateLimitError(int(retry) if retry.isdigit() else None)
        raise RefractRequestError(resp.status, code, detail)

    async def _page_slot(self) -> None:
        """Wait, when needed, so no more than PAGE_BUDGET list pages go out in any PAGE_WINDOW_SECONDS.

        Small accounts never wait; a big library with a long history is spread over a little more than
        a minute instead of running into Refract's 120 requests a minute (and its Retry-After).
        """
        now = monotonic()
        while self._page_times and now - self._page_times[0] >= PAGE_WINDOW_SECONDS:
            self._page_times.popleft()
        if len(self._page_times) >= PAGE_BUDGET:
            await asyncio.sleep(PAGE_WINDOW_SECONDS - (now - self._page_times[0]))
            self._page_times.popleft()
        self._page_times.append(monotonic())

    async def _paginate(
        self,
        path: str,
        params: dict[str, Any] | None = None,
        page_size: int = 200,
        max_pages: int = MAX_PAGES,
    ) -> list[dict]:
        """Every page of a list. All lists share one budget of pages a minute (see _page_slot), so a
        refresh of a big library and a long history together stays inside Refract's 120 requests."""
        query = dict(params or {})
        query["limit"] = page_size
        items: list[dict] = []
        seen: set[str] = set()
        for _ in range(max_pages):
            await self._page_slot()
            page = _as_dict(await self._request("GET", path, params=query), "a list")
            data = page.get("data")
            if data is None:
                data = []
            if not isinstance(data, list):
                raise RefractRequestError(200, "bad_response", "Refract sent a list in an unexpected form")
            items.extend(_clean_item(i) for i in data if isinstance(i, dict))
            cursor = page.get("next_cursor")
            if not page.get("has_more") or not isinstance(cursor, str) or not cursor or cursor in seen:
                break
            seen.add(cursor)
            query["cursor"] = cursor
        else:
            if path not in self._cut_logged:
                self._cut_logged.add(path)
                LOGGER.warning(
                    "Refract's %s has more than %d pages; only the first %d are read", path, max_pages, max_pages
                )
        return items

    # ----------------------------------------------------------------- reads
    async def get_me(self) -> dict[str, Any]:
        return _as_dict(await self._request("GET", "/me", use_etag=True), "the account")

    async def get_library(self) -> list[dict[str, Any]]:
        return await self._paginate("/library")

    async def get_up_next(self) -> list[dict[str, Any]]:
        """Every show being watched (the API pages at 50)."""
        items = await self._paginate("/up-next", page_size=50)
        return [i for i in items if isinstance(i.get("show"), dict)]

    async def get_episode_history(self) -> list[dict[str, Any]]:
        return await self._paginate("/history/episodes", max_pages=HISTORY_MAX_PAGES)

    async def get_movie_history(self) -> list[dict[str, Any]]:
        return await self._paginate("/history/movies", max_pages=HISTORY_MAX_PAGES)

    async def get_game_sessions(self) -> list[dict[str, Any]]:
        """Dated play sessions of the member's games (newer Refract API; empty where it isn't there)."""
        return await self._paginate("/games/sessions", max_pages=HISTORY_MAX_PAGES)

    async def get_changes_head(self) -> str:
        """A cursor meaning "now", taken before a full read."""
        return _cursor(_as_dict(await self._request("GET", "/changes/head"), "the changes head").get("cursor"))

    async def get_changes(self, cursor: str, limit: int = 100) -> dict[str, Any]:
        """One page of the changes feed after `cursor`: `data`, `next_cursor`, `has_more`."""
        try:
            page = _as_dict(
                await self._request(
                    "GET", "/changes", params={"cursor": _cursor(cursor), "limit": limit, "include": "games"}
                ),
                "the changes",
            )
        except RefractRequestError as err:
            if err.status == 410:
                raise RefractSyncResetError(410, err.code, "The changes cursor expired") from None
            raise
        data = page.get("data")
        if data is None:
            data = []
        if not isinstance(data, list):
            raise RefractRequestError(200, "bad_response", "Refract sent the changes in an unexpected form")
        return {
            "data": [c for c in data if isinstance(c, dict)],
            "next_cursor": _cursor(page.get("next_cursor")),
            "has_more": page.get("has_more") is True,
        }

    async def get_stats(self) -> dict[str, Any]:
        return _as_dict(await self._request("GET", "/stats", use_etag=True), "the statistics")

    async def get_calendar(self, start: str, days: int) -> Any:
        return await self._request(
            "GET", "/calendar", params={"start": start, "days": days}, use_etag=True
        )

    async def find_refract_id(self, id_type: str, ext_id: str, media_type: str) -> str | None:
        """Resolve a TMDB / IMDb / TVDB id to a Refract id."""
        ext = str(ext_id)
        if id_type == "imdb":
            ok = valid_imdb_id(ext)
        elif id_type in ("tmdb", "tvdb"):
            ok = ext.isascii() and ext.isdigit() and valid_numeric_id(int(ext))
        else:
            ok = False
        if not ok:
            raise RefractInvalidIdError(f"{id_type} id")
        if media_type not in ("movie", "show"):
            raise RefractInvalidIdError("media type")
        res = await self._request(
            "GET", f"/search/{id_type}/{quote(ext, safe='')}", params={"type": media_type}
        )
        data = res.get("data") if isinstance(res, dict) else None
        if isinstance(data, dict):
            data = [data]
        if not isinstance(data, list) or not data or not isinstance(data[0], dict):
            return None
        found = _scalar_ids(data[0].get("ids")).get("refract")
        return found if valid_refract_id(found) else None

    # ---------------------------------------------------------------- writes
    @staticmethod
    def _id(refract_id: str) -> str:
        """The id as a path segment; anything that is not a plain Refract id is refused before a request."""
        if not valid_refract_id(refract_id):
            raise RefractInvalidIdError("Refract id")
        return quote(refract_id, safe="")

    async def set_library_status(self, refract_id: str, status: str) -> Any:
        return await self._request("PUT", f"/library/{self._id(refract_id)}", json={"status": status})

    async def add_to_watchlist(self, refract_id: str) -> Any:
        return await self._request("PUT", f"/watchlist/{self._id(refract_id)}")

    async def remove_from_watchlist(self, refract_id: str) -> Any:
        return await self._request("DELETE", f"/watchlist/{self._id(refract_id)}")

    async def set_episode_watched(
        self,
        show_id: str,
        season: int,
        number: int,
        *,
        watched: bool = True,
        watched_at: str | None = None,
    ) -> Any:
        path = f"/history/episodes/{self._id(show_id)}/{int(season)}/{int(number)}"
        if not watched:
            return await self._request("DELETE", path)
        body = {"watched_at": watched_at} if watched_at else None
        return await self._request("PUT", path, json=body)

    async def log_movie_play(
        self, movie_id: str, idempotency_key: str, watched_at: str | None = None
    ) -> Any:
        body: dict[str, Any] = {"movie_id": self._id(movie_id)}
        if watched_at:
            body["watched_at"] = watched_at
        return await self._request(
            "POST", "/history/movies", json=body, headers={"Idempotency-Key": idempotency_key}
        )

    async def log_rewatch(
        self,
        show_id: str,
        season: int,
        number: int,
        idempotency_key: str,
        watched_at: str | None = None,
    ) -> Any:
        body: dict[str, Any] = {"show_id": self._id(show_id), "season": int(season), "number": int(number)}
        if watched_at:
            body["watched_at"] = watched_at
        return await self._request(
            "POST",
            "/history/rewatches",
            json=body,
            headers={"Idempotency-Key": idempotency_key},
        )
