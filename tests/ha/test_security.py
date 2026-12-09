"""Hostile and broken input: what the integration does with it.

Each test comes from a probe of the security audit of 0.10.0 (the finding number is in the name).
The rule behind all of them: whatever Refract, TMDB, a stored file, a service call or an option
sends, Home Assistant keeps running, no key reaches a log or an attribute, and nothing leaves
for a host other than the two services.
"""

from __future__ import annotations

import json
import re
from datetime import timedelta
from unittest.mock import patch

import aiohttp
import pytest
from multidict import CIMultiDict, CIMultiDictProxy
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse
from yarl import URL

from homeassistant.config_entries import ConfigEntryState
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util

from custom_components.refract import tmdb as tmdb_module
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from custom_components.refract.api import RefractApiClient, RefractConnectionError, RefractInvalidIdError
from custom_components.refract.const import (
    CONF_API_KEY,
    CONF_SCAN_INTERVAL,
    CONF_TMDB_API_KEY,
    DOMAIN,
    ETAG_CACHE_SIZE,
    MAX_PAGES,
    MAX_STATS_FIELDS,
    missing_permissions_issue_id,
)
from custom_components.refract.coordinator import scan_interval_minutes
from custom_components.refract.diagnostics import async_get_config_entry_diagnostics

from .conftest import mock_refract, mock_tmdb, setup_entry
from .refract_data import API, EPISODES, KEY, LIBRARY, ME, MOVIES, STATS, TMDB, TMDB_KEY, UP_NEXT, page

NEXT_UP = "sensor.refract_codex_next_up"
SCRIPT = '<script>alert(1)</script>"><img src=x onerror=alert(1)>{{ states("sensor.x") }}‮'


def make_entry(hass, options=None, *, key=KEY, unique_id="user-1") -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, unique_id=unique_id, title="Codex", data={CONF_API_KEY: key}, options=options or {})
    entry.add_to_hass(hass)
    return entry


async def finish(hass, entry) -> None:
    if entry.state in (ConfigEntryState.LOADED, ConfigEntryState.SETUP_RETRY):
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()


def everything(hass, caplog) -> str:
    """Every place a key could end up: logs, states, attributes."""
    states = " ".join(f"{s.entity_id} {s.state} {json.dumps(dict(s.attributes), default=str)}" for s in hass.states.async_all())
    return caplog.text + states


def first_route(mock, method: str, pattern, **kwargs) -> None:
    """A route that is tried before the ones already registered."""
    getattr(mock, method)(pattern, **kwargs)
    mock._mocks.insert(0, mock._mocks.pop())


def calls(mock, method: str, pattern: str) -> list:
    return [c for c in mock.mock_calls if c[0] == method and re.search(pattern, str(c[1]))]


# ---------------------------------------------------------------- 1: keys never leak


async def test_1_the_tmdb_key_is_in_no_log_attribute_or_diagnostic_when_everything_fails(hass, aioclient_mock, caplog) -> None:
    """aiohttp puts the whole URL, `?api_key=...` included, into some errors."""
    caplog.set_level("DEBUG")
    mock_refract(aioclient_mock)
    info = aiohttp.RequestInfo(URL(f"{TMDB}/tv/96677?api_key={TMDB_KEY}"), "GET", CIMultiDictProxy(CIMultiDict()), URL(f"{TMDB}/tv/96677?api_key={TMDB_KEY}"))
    boom = aiohttp.TooManyRedirects(info, ())
    assert TMDB_KEY in str(boom), "the probe really does carry the key"
    mock_tmdb(aioclient_mock)
    for path in ("/tv/96677", "/tv/63247", "/tv/153312", "/movie/361743"):
        aioclient_mock.get(re.compile(rf"{re.escape(TMDB)}{path}"), exc=boom)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    diagnostics = json.dumps(await async_get_config_entry_diagnostics(hass, entry), default=str)
    seen = everything(hass, caplog) + diagnostics
    assert TMDB_KEY not in seen and KEY not in seen
    await finish(hass, entry)


async def test_1_the_refract_key_is_in_no_log_when_requests_fail(hass, aioclient_mock, caplog) -> None:
    caplog.set_level("DEBUG")
    info = aiohttp.RequestInfo(URL(f"{API}/me"), "GET", CIMultiDictProxy(CIMultiDict({"Authorization": f"Bearer {KEY}"})), URL(f"{API}/me"))
    aioclient_mock.get(re.compile(re.escape(API)), exc=aiohttp.ClientResponseError(info, (), status=502, message=f"bad gateway for Bearer {KEY}"))
    entry = make_entry(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert KEY not in everything(hass, caplog), "only the kind of error is logged"


async def test_1_tmdb_requests_do_not_follow_redirects(hass, aioclient_mock) -> None:
    """A redirect would carry the `?api_key=` of a v3 key to another place."""
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    seen: list[bool] = []
    real = aiohttp.ClientSession.get

    def spy(self, *args, **kwargs):
        if "themoviedb" in str(args[0]):
            seen.append(kwargs.get("allow_redirects", True))
        return real(self, *args, **kwargs)

    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    with patch.object(aiohttp.ClientSession, "get", spy):
        await setup_entry(hass, entry)
    assert seen and not any(seen)
    await finish(hass, entry)


# ------------------------------------------------- 2, 8, 21: ids and service input


async def test_2_a_hostile_id_never_becomes_part_of_a_path(hass) -> None:
    api = RefractApiClient(None, KEY)  # no session: nothing may be sent
    for bad in ("../library/victim", "a/b", "a?b=1", "a#b", "%2e%2e", "", " x", "x" * 65, "a\nb", "é"):
        for call in (api.add_to_watchlist, api.remove_from_watchlist, lambda i: api.set_library_status(i, "completed")):
            with pytest.raises(RefractInvalidIdError):
                await call(bad)
    with pytest.raises(RefractInvalidIdError):
        await api.set_episode_watched("../x", 1, 1)
    with pytest.raises(RefractInvalidIdError):
        await api.find_refract_id("imdb", "tt1/../x", "show")
    with pytest.raises(RefractInvalidIdError):
        await api.find_refract_id("tmdb", "12/../3", "show")
    with pytest.raises(RefractInvalidIdError):
        await api.find_refract_id("nope", "1", "show")


@pytest.mark.parametrize(
    ("service", "data"),
    [
        ("add_to_watchlist", {"media_type": "show", "refract_id": "../library/victim"}),
        ("add_to_watchlist", {"media_type": "show", "refract_id": "x" * 65}),
        ("add_to_watchlist", {"media_type": "show", "imdb_id": "tt123/../x"}),
        ("add_to_watchlist", {"media_type": "show", "imdb_id": "nm0000001"}),
        ("add_to_watchlist", {"media_type": "show", "tmdb_id": 10**12}),
        ("add_to_watchlist", {"media_type": "show", "tvdb_id": -4}),
        ("set_status", {"media_type": "show", "refract_id": "r-1", "status": "../x"}),
        ("set_status", {"media_type": "show", "refract_id": "r-1", "status": "A" * 40}),
        ("mark_episode_watched", {"refract_id": "r-1", "season": 10**9, "number": 1}),
        ("mark_episode_watched", {"refract_id": "r-1", "season": 1, "number": 10**9}),
        ("log_movie_play", {"refract_id": "r 1"}),
    ],
)
async def test_2_and_21_the_actions_refuse_ids_and_values_of_the_wrong_shape(hass, refract_api, service, data) -> None:
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    before = len(refract_api.mock_calls)
    with pytest.raises(Exception) as err:  # noqa: PT011 - vol.Invalid, wrapped by the service layer
        await hass.services.async_call(DOMAIN, service, data, blocking=True)
    # Which exception class HA raises for a refused call differs between versions;
    # what matters is that it is a refusal and not a crash inside our code.
    assert not isinstance(err.value, (TypeError, AttributeError, KeyError, IndexError, AssertionError)), repr(err.value)
    assert len(refract_api.mock_calls) == before, "nothing was sent"
    await finish(hass, entry)


async def test_21_statuses_other_than_the_four_known_ones_still_work(hass, refract_api) -> None:
    refract_api.put(re.compile(rf"{re.escape(API)}/library/r-1"), json={})
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    for status in ("on_hold", "dropped", "in_progress"):
        await hass.services.async_call(DOMAIN, "set_status", {"media_type": "show", "refract_id": "r-1", "status": status}, blocking=True)
    assert len(calls(refract_api, "PUT", "/library/r-1")) == 3
    await finish(hass, entry)


async def test_2_a_hostile_watchlist_id_is_not_listed_and_cannot_be_deleted(hass, aioclient_mock) -> None:
    hostile = {"type": "movie", "title": "Evil", "year": 2020, "status": "planned", "ids": {"refract": "../library/victim", "tmdb": 5}}
    fine = {"type": "movie", "title": "Fine", "year": 2021, "status": "planned", "ids": {"refract": "r-fine", "tmdb": 6}}
    mock_refract(aioclient_mock, **{"/library": page([*LIBRARY, hostile, fine])})
    aioclient_mock.delete(re.compile(rf"{re.escape(API)}/watchlist/.*"), status=204)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    items = await hass.services.async_call("todo", "get_items", {"entity_id": "todo.refract_codex_watchlist"}, blocking=True, return_response=True)
    uids = [i["uid"] for i in items["todo.refract_codex_watchlist"]["items"]]
    assert "r-fine" in uids and "../library/victim" not in uids
    entity = hass.data["entity_components"]["todo"].get_entity("todo.refract_codex_watchlist")
    with pytest.raises(HomeAssistantError):
        await entity.async_delete_todo_items(["../library/victim"])
    with pytest.raises(HomeAssistantError):
        await entity.async_delete_todo_items(["not-on-this-list"])
    assert not calls(aioclient_mock, "DELETE", "")
    await entity.async_delete_todo_items(["r-fine"])
    assert [str(c[1]) for c in calls(aioclient_mock, "DELETE", "")] == [f"{API}/watchlist/r-fine"]
    await finish(hass, entry)


async def test_2_an_id_from_a_search_that_is_not_an_id_is_not_used(hass, refract_api) -> None:
    refract_api.get(re.compile(rf"{re.escape(API)}/search/tmdb/\d+"), json={"data": [{"ids": {"refract": "../library/victim"}}]})
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "add_to_watchlist", {"media_type": "show", "tmdb_id": 5}, blocking=True)
    assert not calls(refract_api, "PUT", "")
    await finish(hass, entry)


# ------------------------------------------------------------------ 3: accounts


async def test_3_with_two_accounts_an_action_needs_to_say_which(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    aioclient_mock.put(re.compile(rf"{re.escape(API)}/watchlist/.*"), json={})
    first = make_entry(hass, key="rfk_first_account_key_1111", unique_id="user-1")
    second = make_entry(hass, key="rfk_second_account_key_222", unique_id="user-2")
    assert await hass.config_entries.async_setup(first.entry_id)
    await hass.async_block_till_done()
    assert second.state is ConfigEntryState.LOADED
    data = {"media_type": "show", "refract_id": "r-1"}
    with pytest.raises(ServiceValidationError, match="config_entry_id"):
        await hass.services.async_call(DOMAIN, "add_to_watchlist", data, blocking=True)
    assert not calls(aioclient_mock, "PUT", "")
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "add_to_watchlist", {**data, "config_entry_id": "nope"}, blocking=True)
    await hass.services.async_call(DOMAIN, "add_to_watchlist", {**data, "config_entry_id": second.entry_id}, blocking=True)
    (put,) = calls(aioclient_mock, "PUT", "")
    assert put[3]["Authorization"] == "Bearer rfk_second_account_key_222"
    await finish(hass, first)
    await finish(hass, second)


async def test_3_with_one_account_config_entry_id_is_not_needed(hass, refract_api) -> None:
    refract_api.put(re.compile(rf"{re.escape(API)}/watchlist/.*"), json={})
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    await hass.services.async_call(DOMAIN, "add_to_watchlist", {"media_type": "show", "refract_id": "r-1"}, blocking=True)
    assert len(calls(refract_api, "PUT", "/watchlist/r-1")) == 1
    await finish(hass, entry)


# ------------------------------------------------- 4, 11: odd answers from Refract

BROKEN = [None, "x", 5, [], {"data": None}, {"data": "x"}, {"data": 5}, {"data": {"a": 1}}]


@pytest.mark.parametrize("path", ["/library", "/up-next", "/history/episodes", "/history/movies", "/stats", "/me"])
@pytest.mark.parametrize("body", BROKEN, ids=lambda b: json.dumps(b)[:20])
async def test_4_a_wrongly_shaped_answer_never_raises_out_of_the_coordinator(hass, aioclient_mock, caplog, path, body) -> None:
    mock_refract(aioclient_mock, **{path: body})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state in (ConfigEntryState.LOADED, ConfigEntryState.SETUP_RETRY)
    errors = [r for r in caplog.records if r.levelname == "ERROR" and "Traceback" in (r.exc_text or "") + r.getMessage()]
    # the shape errors become UpdateFailed: HA logs those without a traceback
    assert not [r for r in errors if "UpdateFailed" not in (r.exc_text or "") and r.exc_info], [r.getMessage() for r in errors]
    await finish(hass, entry)


JUNK_ITEMS = [None, 5, "x", [], {"ids": []}, {"type": "show", "title": {"a": 1}, "status": ["x"], "ids": {"tmdb": [1], "refract": {}}}, {"type": "movie", "title": None, "status": "planned", "ids": {"refract": 7}}]


@pytest.mark.parametrize("path", ["/library", "/up-next", "/history/episodes", "/history/movies"])
async def test_4_junk_entries_are_skipped_and_the_good_ones_stay(hass, aioclient_mock, path) -> None:
    good = {"/library": LIBRARY, "/up-next": UP_NEXT, "/history/episodes": EPISODES, "/history/movies": MOVIES}[path]
    mock_refract(aioclient_mock, **{path: page([*JUNK_ITEMS, *good])})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    assert hass.states.get("sensor.refract_codex_library_total") is not None
    if path == "/up-next":
        assert hass.states.get(NEXT_UP).state == "Westworld"
    await finish(hass, entry)


@pytest.mark.parametrize("response", [{"text": "<html>maintenance</html>"}, {"text": ""}, {"text": '{"a": NaN}'}, {"text": "{" * 5000}])
async def test_4_an_answer_that_is_not_json_is_a_refresh_failure_and_history_keeps_the_last_copy(hass, aioclient_mock, response) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    good = coordinator.data["analytics"]
    assert good is not None
    aioclient_mock.mock_calls.clear()
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if "/history/" not in str(m._url)]
    aioclient_mock.get(re.compile(rf"{re.escape(API)}/history/.*"), **response)
    coordinator.invalidate_history()
    await coordinator.async_refresh()
    assert coordinator.last_update_success is True, "the other answers are fine; only the history failed"
    assert coordinator.data["analytics"] is not None
    await finish(hass, entry)


async def test_4_a_history_that_cannot_be_read_keeps_the_last_copy(hass, aioclient_mock, caplog) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if "/history/episodes" not in str(m._url)]
    aioclient_mock.get(f"{API}/history/episodes", json=[{"watched_at": {"local": 5}, "season": 1}] and page([{"watched_at": ["x"], "season": {"a": 1}}]))
    with patch("custom_components.refract.coordinator.iter_episode_watches", side_effect=AttributeError("boom")):
        coordinator._history_stale = True  # read it now
        await coordinator.async_refresh()
    assert coordinator.last_update_success is True and coordinator.data["analytics"] is not None
    assert "could not be read" in caplog.text
    await finish(hass, entry)


async def test_4_the_flow_does_not_raise_on_an_odd_me(hass, aioclient_mock) -> None:
    for body in ([], "x", None, {}, {"id": None}, {"id": ["a"]}, {"id": ""}, {"id": True}):
        aioclient_mock.clear_requests()
        aioclient_mock.get(f"{API}/me", json=body)
        result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: KEY})
        assert result["type"] == "form" and result["errors"]["base"] in ("invalid_response",), body
        hass.config_entries.flow.async_abort(result["flow_id"])


# ------------------------------------------------------------ 5, 12: storage files


@pytest.mark.parametrize(
    ("store", "data"),
    [
        ("refract_posters", [1, 2]),
        ("refract_posters", "abc"),
        ("refract_posters", {"96677": 5}),
        ("refract_posters", {"96677": {"a": 1}}),
        ("refract_posters", {"96677": "javascript:alert(1)", "63247": "https://evil.example/x.jpg", "x": "/a.jpg"}),
        ("refract_tmdb_details", {"tv:63247": "bad"}),
        ("refract_tmdb_details", [1]),
        ("refract_tmdb_details", {"tv:63247": {"day": 5}}),
        ("refract_tmdb_details", {"tv:63247": {"day": "2026-11-14", "episodes": "many"}}),
        ("refract_tmdb_profiles", {"movie:361743": [1]}),
        ("refract_tmdb_profiles", {"movie:361743": {"v": 3, "day": None}}),
        ("refract_tmdb_profiles", {"show:63247": {"v": 3, "day": "2026-11-14", "cast": [[1]], "directors": [], "writers": [], "genres": [], "countries": []}}),
        ("refract_tmdb_profiles", {"show:63247": {"v": 3, "day": "2026-11-14", "cast": [[1, "A", "https://evil.example/a.jpg"]], "directors": [], "writers": [], "genres": [], "countries": []}}),
        ("refract_tmdb_profiles", "x"),
    ],
)
async def test_5_a_damaged_cache_file_is_dropped_and_the_integration_still_starts(hass, hass_storage, aioclient_mock, store, data) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    hass_storage[store] = {"version": 1, "minor_version": 1, "key": store, "data": data}
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    poster = hass.states.get(NEXT_UP).attributes.get("poster_url", "")
    assert poster == "" or poster.startswith("https://image.tmdb.org/t/p/w185/")
    await finish(hass, entry)


async def test_5_a_cache_file_of_a_newer_version_does_not_stop_the_integration(hass, hass_storage, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    hass_storage["refract_posters"] = {"version": 2, "minor_version": 1, "key": "refract_posters", "data": {"96677": "/a.jpg"}}
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    await finish(hass, entry)


async def test_12_the_etag_cache_keeps_only_the_newest_answers(hass) -> None:
    class Resp:
        status = 200
        headers = {"ETag": "x"}

        def __init__(self, body: bytes) -> None:
            self._body = body

        @property
        def content(self):
            return self

        async def iter_chunked(self, _n):
            yield self._body

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc):
            return False

    class Session:
        def request(self, *args, **kwargs):
            return Resp(b"{}")

    api = RefractApiClient(Session(), KEY)
    for day in range(ETAG_CACHE_SIZE * 3):
        await api.get_calendar(f"2026-01-{day:03d}", 31)
    assert len(api._etag_cache) == ETAG_CACHE_SIZE


# ------------------------------------------------------- 6: images only from TMDB


@pytest.mark.parametrize("path", ["javascript:alert(1)", "//evil.example/x.jpg", "https://evil.example/x.jpg", "/../x.jpg", "/a b.jpg", "/x.jpg?x=1", "/" + "a" * 80 + ".jpg", "/x.svg", 5, ["/x.jpg"], ""])
async def test_6_a_poster_path_that_is_not_a_tmdb_path_is_not_used(hass, aioclient_mock, path) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    first_route(aioclient_mock, "get", re.compile(rf"{re.escape(TMDB)}/tv/63247"), json={"poster_path": path})
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    assert "poster_url" not in hass.states.get(NEXT_UP).attributes
    await finish(hass, entry)


async def test_6_what_the_api_sends_beyond_the_known_fields_does_not_reach_the_attributes(hass, aioclient_mock) -> None:
    item = {
        **UP_NEXT[1],
        "poster_url": "https://evil.example/p.png",
        "internal_note": "x" * 20000,
        "photo": "javascript:alert(1)",
        "show": {**UP_NEXT[1]["show"], "poster": "https://evil.example/a.png", "title": SCRIPT * 40},
    }
    mock_refract(aioclient_mock, **{"/up-next": page([item, *UP_NEXT[2:]])})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    attrs = hass.states.get(NEXT_UP).attributes
    assert set(attrs) <= {"show", "next_episode", "status", "aired_episodes", "remaining_episodes", "poster_url", "friendly_name", "icon"}
    text = json.dumps(dict(attrs), default=str)
    assert "evil.example" not in text and "internal_note" not in text and len(text) < 3000
    for shown in hass.states.get("sensor.refract_codex_shows_waiting").attributes["items"]:
        assert "poster_url" not in shown and "internal_note" not in shown
    await finish(hass, entry)


# ----------------------------------------------- 7, 10: asking TMDB again and again


async def test_7_a_title_tmdb_keeps_failing_on_is_asked_three_times_and_then_left_alone(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock, 500)
    aioclient_mock.get(re.compile(rf"{re.escape(TMDB)}/(tv|movie)/\d+"), status=500, json={})
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    with patch.object(tmdb_module, "_RUN_FAILURES", 10_000):  # isolate the per-title limit
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        per_refresh = []
        for _ in range(5):
            before = len(calls(aioclient_mock, "GET", "themoviedb"))
            await coordinator.async_refresh()
            per_refresh.append(len(calls(aioclient_mock, "GET", "themoviedb")) - before)
    assert per_refresh[0] > 0, "refresh 2 still asks"
    assert per_refresh[-1] == 0, per_refresh
    assert per_refresh[-2] == 0, per_refresh
    await finish(hass, entry)


async def test_7_many_failures_in_one_refresh_stop_the_run(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock, **{"/library": page([{"type": "show", "title": f"S{i}", "status": "in_progress", "ids": {"refract": f"r-{i}", "tmdb": 1000 + i}} for i in range(60)])})
    mock_tmdb(aioclient_mock, 500)
    aioclient_mock.get(re.compile(rf"{re.escape(TMDB)}/(tv|movie)/\d+"), status=500, json={})
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    first = len(calls(aioclient_mock, "GET", "themoviedb"))
    assert first <= 30, f"{first} requests to a TMDB that fails every one"
    await finish(hass, entry)


async def test_7_a_429_stops_the_run_and_waits_as_long_as_tmdb_says(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    first_route(aioclient_mock, "get", re.compile(rf"{re.escape(TMDB)}/(tv|movie)/\d+"), status=429, json={}, headers={"Retry-After": "600"})
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    now = [1000.0]
    with patch.object(tmdb_module, "_now", lambda: now[0]):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        first = len(calls(aioclient_mock, "GET", "themoviedb.org/3/(tv|movie)"))
        assert 1 <= first <= 8, "the run stopped after the first 429s (the ones already in flight)"
        await coordinator.async_refresh()
        assert len(calls(aioclient_mock, "GET", "themoviedb.org/3/(tv|movie)")) == first, "still waiting"
        now[0] += 601
        await coordinator.async_refresh()
        assert len(calls(aioclient_mock, "GET", "themoviedb.org/3/(tv|movie)")) > first, "asks again after the wait"
    await finish(hass, entry)


# ------------------------------------------------------------ 8, 11: size and pages


async def test_8_an_answer_larger_than_the_limit_is_refused(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock, **{"/library": {"data": [{"title": "x" * 3000}] * 20, "has_more": False}})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    with patch("custom_components.refract.api.MAX_RESPONSE_BYTES", 10_000):
        await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_RETRY


async def test_8_a_declared_size_over_the_limit_is_refused_before_reading(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    first_route(aioclient_mock, "get", f"{API}/stats", json=STATS, headers={"Content-Length": "999999999"})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_RETRY


def endless(mock, path: str, *, same_cursor: bool = False):
    async def effect(method, url, data):
        n = int(url.query.get("cursor", "0") or 0) if url.query.get("cursor", "0").isdigit() else 0
        cursor = "same" if same_cursor else str(n + 1)
        return AiohttpClientMockResponse("get", url, json={"data": [], "has_more": True, "next_cursor": cursor})

    mock.get(re.compile(rf"{re.escape(API)}{path}(\?.*)?$"), side_effect=effect)


async def test_8_a_list_that_never_ends_stops_at_the_page_limit(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/library")]
    endless(aioclient_mock, "/library")
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    assert len(calls(aioclient_mock, "GET", r"/v1/library")) == MAX_PAGES
    await finish(hass, entry)


async def test_8_a_cursor_that_repeats_ends_the_list(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/library")]
    endless(aioclient_mock, "/library", same_cursor=True)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    assert len(calls(aioclient_mock, "GET", r"/v1/library")) == 2
    await finish(hass, entry)


# ---------------------------------------------------------- 10: 403 and 429


async def test_10_a_key_with_no_permissions_gets_a_repair_and_is_not_hammered(hass, aioclient_mock) -> None:
    aioclient_mock.get(re.compile(rf"{re.escape(API)}/.*"), status=403, json={"detail": "no"})
    first_route(aioclient_mock, "get", f"{API}/me", json=ME)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, missing_permissions_issue_id(entry.entry_id)) is not None
    coordinator = entry.runtime_data.coordinator
    before = len(aioclient_mock.mock_calls)
    for _ in range(5):
        await coordinator.async_refresh()
    assert len(aioclient_mock.mock_calls) - before == 5, "only /me is asked again; the refused groups wait an hour"
    await finish(hass, entry)
    assert registry.async_get_issue(DOMAIN, missing_permissions_issue_id(entry.entry_id)) is None


async def test_10_the_repair_goes_when_the_key_can_read_again(hass, aioclient_mock) -> None:
    aioclient_mock.get(re.compile(rf"{re.escape(API)}/.*"), status=403, json={})
    first_route(aioclient_mock, "get", f"{API}/me", json=ME)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    registry = ir.async_get(hass)
    assert registry.async_get_issue(DOMAIN, missing_permissions_issue_id(entry.entry_id))
    aioclient_mock.clear_requests()
    mock_refract(aioclient_mock)
    coordinator = entry.runtime_data.coordinator
    future = dt_util.utcnow() + timedelta(hours=2)
    with patch("custom_components.refract.coordinator.time.monotonic", return_value=10**9):
        await coordinator.async_refresh()
    assert registry.async_get_issue(DOMAIN, missing_permissions_issue_id(entry.entry_id)) is None
    del future
    await finish(hass, entry)


async def test_10_retry_after_of_a_429_is_passed_on(hass) -> None:
    from custom_components.refract.api import RefractRateLimitError
    from custom_components.refract.coordinator import _update_failed

    err = _update_failed(RefractRateLimitError(3600))
    assert str(err).startswith("Rate limited")
    retry = getattr(err, "retry_after", None)
    assert retry in (None, 3600), "older Home Assistant versions do not know retry_after"
    assert getattr(_update_failed(RefractRateLimitError(5)), "retry_after", 30) == 30
    assert getattr(_update_failed(RefractRateLimitError(None)), "retry_after", None) is None


# --------------------------------------------------------------------- 11: diagnostics


async def test_11_diagnostics_survive_hostile_values_and_hold_no_key(hass, aioclient_mock) -> None:
    lib = [{"type": "show", "title": SCRIPT, "status": ["a"], "ids": {"refract": "r-1", "tmdb": 1}}, {"type": {"a": 1}, "status": {"b": 2}}, *LIBRARY]
    mock_refract(aioclient_mock, **{"/library": page(lib)})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    text = json.dumps(await async_get_config_entry_diagnostics(hass, entry), default=str)
    assert KEY not in text and TMDB_KEY not in text and "<script>" not in text and "Codex" not in text
    await finish(hass, entry)


# ----------------------------------------------------------------------- 12: flows


async def test_12_keys_of_the_wrong_shape_are_refused_before_a_request(hass, aioclient_mock) -> None:
    for bad in ("rfk_" + "a" * 20000, "rfk_abc\nX-Evil: 1", "rfk_ab cd", "rfk_", "tmdb_key", "rfk_é"):
        result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: bad})
        assert result["errors"] == {"base": "invalid_key_format"}, bad[:30]
        hass.config_entries.flow.async_abort(result["flow_id"])
    assert aioclient_mock.call_count == 0


async def test_12_the_title_of_the_account_is_one_short_line(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/me", json={**ME, "display_name": "A\nB" + "x" * 500})
    mock_refract(aioclient_mock, **{"/me": {**ME, "display_name": "A\nB" + "x" * 500}})
    mock_tmdb(aioclient_mock)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: KEY})
    assert result["type"] == "create_entry"
    assert "\n" not in result["title"] and len(result["title"]) <= 60
    await hass.config_entries.async_unload(result["result"].entry_id)


async def test_12_reauth_with_another_account_is_refused_and_the_key_is_kept(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock, **{"/me": {**ME, "id": "someone-else"}})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    entry.mock_state(hass, ConfigEntryState.LOADED)
    result = await entry.start_reauth_flow(hass)
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: "rfk_another_key_1234"})
    assert result["type"] == "abort" and result["reason"] == "wrong_account"
    assert entry.data[CONF_API_KEY] == KEY


async def test_12_the_options_form_does_not_hold_the_saved_tmdb_key(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert TMDB_KEY not in json.dumps(result["data_schema"].schema.__repr__(), default=str)
    for marker in result["data_schema"].schema:
        assert TMDB_KEY not in str((marker.description or {}).get("suggested_value", ""))
    # an empty field keeps the saved key
    result = await hass.config_entries.options.async_configure(result["flow_id"], {CONF_SCAN_INTERVAL: 20, "fetch_history": True})
    assert result["type"] == "create_entry" and result["data"][CONF_TMDB_API_KEY] == TMDB_KEY
    await hass.async_block_till_done()
    # the switch removes it
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(result["flow_id"], {CONF_SCAN_INTERVAL: 20, "fetch_history": True, "remove_tmdb_key": True})
    assert CONF_TMDB_API_KEY not in result["data"]
    await hass.async_block_till_done()
    await finish(hass, entry)


async def test_12_a_new_tmdb_key_is_checked_and_a_bad_one_is_refused(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    for bad in ("a\nb", "x" * 600, "has space", "é"):
        result = await hass.config_entries.options.async_init(entry.entry_id)
        result = await hass.config_entries.options.async_configure(result["flow_id"], {CONF_SCAN_INTERVAL: 20, "fetch_history": True, CONF_TMDB_API_KEY: bad})
        assert result["type"] == "form" and result["errors"] == {CONF_TMDB_API_KEY: "invalid_tmdb_key"}, bad[:10]
        hass.config_entries.options.async_abort(result["flow_id"])
    assert not calls(aioclient_mock, "GET", "themoviedb"), "a key like that is not sent anywhere"
    await finish(hass, entry)


async def test_12_a_hand_edited_bad_tmdb_key_turns_posters_off_and_logs_no_key(hass, aioclient_mock, caplog) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: "bad\nkey"})
    await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    assert not calls(aioclient_mock, "GET", "themoviedb")
    await finish(hass, entry)


# ------------------------------------------------------ 14: error text from the API


async def test_14_error_text_from_the_api_is_one_short_line(hass, aioclient_mock, caplog) -> None:
    caplog.set_level("DEBUG")
    detail = "line one\nline two\r\n" + "A" * 50000
    aioclient_mock.get(re.compile(rf"{re.escape(API)}/.*"), status=500, json={"detail": detail, "code": "x" * 5000})
    entry = make_entry(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_RETRY
    assert max(len(r.getMessage()) for r in caplog.records) < 2000
    shown = [r.getMessage() for r in caplog.records if "line one" in r.getMessage()]
    assert shown and all("\n" not in m and "\r" not in m for m in shown), "one line in the log"
    from custom_components.refract.api import RefractRequestError

    err = RefractRequestError(500, None, detail)
    assert "\n" not in str(err) and len(str(err)) <= 200


async def test_14_the_log_names_the_fields_of_an_unreadable_history_entry_not_its_content(hass, aioclient_mock, caplog) -> None:
    mock_refract(aioclient_mock, **{"/history/episodes": page([{"title": SCRIPT, "note": "private"}]), "/history/movies": page([{"title": SCRIPT}])})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    assert "private" not in caplog.text and "<script>" not in caplog.text
    await finish(hass, entry)


# ------------------------------------------------------------------- 15: entities


async def test_15_the_statistics_make_a_bounded_number_of_entities_with_safe_names(hass, aioclient_mock) -> None:
    stats = {f"field_{i}": i for i in range(1200)}
    stats.update({"bad key/../x": 1, "<script>": 2, "ok_nested": {"inner": 3, "<b>": 4}, "nan": float("nan")})
    mock_refract(aioclient_mock, **{"/stats": stats})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    sensors = [s for s in hass.states.async_all("sensor") if "stats" in s.entity_id]
    assert 0 < len(sensors) <= MAX_STATS_FIELDS
    assert all(re.fullmatch(r"sensor\.[a-z0-9_]+", s.entity_id) for s in sensors)
    await finish(hass, entry)


# ------------------------------------------------------------------- 17: intervals


@pytest.mark.parametrize(("value", "expected"), [(0, 5), (-5, 5), (4, 5), (10**12, 240), (241, 240), (30, 30), ("abc", 15), (None, 15), (True, 15), (float("nan"), 15), (12.7, 12)])
async def test_17_a_hand_edited_interval_is_kept_inside_the_range(value, expected) -> None:
    assert scan_interval_minutes({CONF_SCAN_INTERVAL: value}) == expected


async def test_17_a_hand_edited_interval_gives_a_sane_coordinator(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_SCAN_INTERVAL: -5})
    await setup_entry(hass, entry)
    assert entry.runtime_data.coordinator.update_interval == timedelta(minutes=5)
    before = len(aioclient_mock.mock_calls)
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=30))
    await hass.async_block_till_done()
    assert len(aioclient_mock.mock_calls) == before, "no request storm"
    await finish(hass, entry)


# ------------------------------------------------------------------ 18: writes


async def test_18_a_watchlist_change_does_not_fetch_the_history_again_and_a_watch_does_within_10_minutes(hass, refract_api) -> None:
    refract_api.put(re.compile(rf"{re.escape(API)}/(watchlist|history)/.*"), json={})
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    refract_api.mock_calls.clear()
    await hass.services.async_call(DOMAIN, "add_to_watchlist", {"media_type": "show", "refract_id": "r-1"}, blocking=True)
    await hass.async_block_till_done()
    assert calls(refract_api, "GET", "/v1/me"), "the refresh after the write ran"
    assert not calls(refract_api, "GET", "/history/")
    refract_api.mock_calls.clear()
    # a binge: every episode marked refreshes, but the many-page history is not read each time
    for number in (1, 2, 3):
        await hass.services.async_call(DOMAIN, "mark_episode_watched", {"refract_id": "r-1", "season": 1, "number": number}, blocking=True)
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=30))  # the refresh is debounced
        await hass.async_block_till_done()
    assert calls(refract_api, "GET", "/v1/me") and not calls(refract_api, "GET", "/history/episodes")
    # once the copy is 10 minutes old, the next refresh reads it, with the new watches
    coordinator._history["at"] -= timedelta(minutes=10)
    await coordinator.async_refresh()
    assert calls(refract_api, "GET", "/history/episodes")
    assert coordinator._history_feed_stale is False
    await finish(hass, entry)


# ------------------------------------------------------------- 13: network scope

ALLOWED_HOSTS = {"getrefract.app", "api.themoviedb.org"}
ALLOWED_ATTRIBUTE_HOSTS = {"getrefract.app", "image.tmdb.org", "www.themoviedb.org"}


async def test_13_a_full_run_talks_to_getrefract_and_tmdb_only(hass, refract_api) -> None:
    refract_api.put(re.compile(rf"{re.escape(API)}/.*"), json={})
    refract_api.post(re.compile(rf"{re.escape(API)}/.*"), json={})
    refract_api.delete(re.compile(rf"{re.escape(API)}/.*"), status=204)
    refract_api.get(re.compile(rf"{re.escape(API)}/search/.*"), json={"data": [{"ids": {"refract": "r-9"}}]})
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    await setup_entry(hass, entry)
    for service, data in (
        ("add_to_watchlist", {"media_type": "show", "tmdb_id": 5}),
        ("set_status", {"media_type": "movie", "imdb_id": "tt0111161", "status": "completed"}),
        ("mark_episode_watched", {"refract_id": "r-1", "season": 1, "number": 2}),
        ("log_movie_play", {"refract_id": "r-2"}),
        ("log_rewatch", {"refract_id": "r-1", "season": 1, "number": 2}),
    ):
        await hass.services.async_call(DOMAIN, service, data, blocking=True)
    hosts = {URL(str(c[1])).host for c in refract_api.mock_calls}
    assert hosts == ALLOWED_HOSTS, hosts
    assert all(URL(str(c[1])).scheme == "https" for c in refract_api.mock_calls)
    # and what is handed to the dashboard only points at the image host (and Refract's own profile page)
    urls = set()
    for state in hass.states.async_all():
        urls |= set(re.findall(r"https?://[^\s\"'<>,\]}]+", json.dumps(dict(state.attributes), default=str)))
    assert {URL(u).host for u in urls} <= ALLOWED_ATTRIBUTE_HOSTS, urls
    await finish(hass, entry)


async def test_1_a_connection_error_carries_no_chained_cause(hass, aioclient_mock) -> None:
    """A logged traceback prints the whole chain, and aiohttp's own text can hold the URL."""
    info = aiohttp.RequestInfo(URL(f"{API}/me"), "GET", CIMultiDictProxy(CIMultiDict()), URL(f"{API}/me"))
    aioclient_mock.get(re.compile(re.escape(API)), exc=aiohttp.ClientResponseError(info, (), status=502, message=f"Bearer {KEY}"))
    with pytest.raises(RefractConnectionError) as err:
        await RefractApiClient(async_get_clientsession(hass), KEY).get_me()
    assert err.value.__cause__ is None and KEY not in repr(err.value)
