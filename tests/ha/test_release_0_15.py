"""0.15.0: "Upcoming movies" (watchlist + TMDB release days) and "Upcoming games" (calendar + Steam covers)."""

from __future__ import annotations

import json
import re
from datetime import date, timedelta
from unittest.mock import patch

import aiohttp
from freezegun import freeze_time
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse

from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util import dt as dt_util

from custom_components.refract import analytics, steam
from custom_components.refract.const import CONF_API_KEY, CONF_STEAM_COVERS, CONF_TMDB_API_KEY, DOMAIN
from custom_components.refract.steam import STEAM_ITEMS_URL, STEAM_SEARCH_URL, SteamCovers, cover_url, normalize, pick_match

from .conftest import mock_refract, mock_tmdb, setup_entry


async def get_diagnostics(hass, entry) -> dict:
    from custom_components.refract.diagnostics import async_get_config_entry_diagnostics

    return await async_get_config_entry_diagnostics(hass, entry)
from .refract_data import API, KEY, LIBRARY, TMDB, TMDB_KEY, movie, page

TODAY = "2026-12-30 10:00:00+00:00"
DAY = date(2026, 12, 30)
HASH = "31dd6ce5538a3064749d769527656f9002a382b0"
COVER = f"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1867240/{HASH}/library_capsule.jpg?t=1794488577"


def calendar(*games: tuple[str, str, str]) -> dict:
    """A calendar answer with planned games: (refract id, title, release day)."""
    return {
        "data": [],
        "games": [
            {"game": {"type": "game", "ids": {"refract": gid, "rmdb": None}, "title": title, "original_title": None, "year": int(day[:4])}, "release_date": day}
            for gid, title, day in games
        ],
    }


def store_item(appid: int, name: str, year: int | None = 2027, assets: dict | None = None) -> dict:
    item = {
        "item_type": 0, "id": appid, "success": 1, "visible": True, "name": name, "appid": appid,
        "assets": assets if assets is not None else {
            "asset_url_format": f"steam/apps/{appid}/${{FILENAME}}?t=1794488577",
            "library_capsule": f"{HASH}/library_capsule.jpg",
            "header": f"{HASH}/header.jpg",
        },
    }
    if year is not None:
        item["release"] = {"steam_release_date": int(dt_util.as_timestamp(f"{year}-01-07T00:00:00+00:00")), "is_coming_soon": True}
    return item


def tmdb_release(tmdb: int, primary: str, *dates: tuple[str, int, str]) -> dict:
    """A TMDB movie with release_dates: (country, type, day)."""
    results: dict[str, list] = {}
    for country, kind, day in dates:
        results.setdefault(country, []).append({"type": kind, "release_date": f"{day}T00:00:00.000Z", "certification": "", "note": ""})
    return {
        "id": tmdb, "title": "x", "release_date": primary, "runtime": 100, "poster_path": f"/p{tmdb}.jpg",
        "release_dates": {"results": [{"iso_3166_1": c, "release_dates": r} for c, r in results.items()]},
    }


def calls(mock, prefix: str) -> list:
    return [c for c in mock.mock_calls if str(c[1]).startswith(prefix)]


def make_entry(hass, options: dict | None = None) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, unique_id="user-1", title="Codex", data={CONF_API_KEY: KEY}, options=options or {})
    entry.add_to_hass(hass)
    return entry


# ------------------------------------------------------------------ pure helpers

def test_tmdb_release_info_takes_the_first_theatrical_and_digital_day_anywhere() -> None:
    body = tmdb_release(1, "2027-01-08", ("US", 3, "2027-01-15"), ("US", 2, "2027-01-08"), ("US", 4, "2027-03-02"), ("US", 5, "2027-04-01"), ("GB", 3, "2027-01-01"), ("DE", 4, "2027-02-20"))
    assert analytics.tmdb_release_info(body) == {
        "primary": "2027-01-08", "theatrical": "2027-01-01", "digital": "2027-02-20", "poster": "/p1.jpg", "backdrop": "", "region": "*",
    }, "the first release in any country"
    assert analytics.tmdb_release_info(body, "US") == {
        "primary": "2027-01-08", "theatrical": "2027-01-08", "digital": "2027-03-02", "poster": "/p1.jpg", "backdrop": "", "region": "US",
    }
    gb = analytics.tmdb_release_info(body, "GB")
    assert gb["theatrical"] == "2027-01-01" and gb["digital"] is None
    assert analytics.tmdb_release_info(body, "CY")["theatrical"] is None, "a country TMDB has nothing for"
    for bad in (None, "x", [], {"release_dates": "x"}, {"release_dates": {"results": [None, {"iso_3166_1": "US", "release_dates": [None, {"type": True, "release_date": "2027-01-01"}]}]}}):
        info = analytics.tmdb_release_info(bad, "US")
        assert info is None or (info["theatrical"] is None and info["digital"] is None)


def _planned(title: str, tmdb: int) -> dict:
    return {**movie(title, 2027, tmdb), "status": "planned"}


def test_upcoming_movies_get_their_next_release_soonest_first() -> None:
    library = [
        _planned("Digital next", 1),  # out in theaters already, digital to come
        _planned("Theaters soon", 2),
        _planned("Only TMDB's date", 3),
        _planned("Out everywhere", 4),
        _planned("Too far off", 5),
        _planned("Unknown to TMDB", 6),
        {**movie("Watched", 2027, 7), "status": "completed"},
    ]
    releases = {
        "movie:1": {"primary": "2026-11-01", "theatrical": "2026-11-01", "digital": "2027-02-10", "poster": "/a.jpg"},
        "movie:2": {"primary": "2027-01-08", "theatrical": "2027-01-08", "digital": "2027-04-01", "poster": ""},
        "movie:3": {"primary": "2027-03-05", "theatrical": None, "digital": None, "poster": ""},
        "movie:4": {"primary": "2026-01-01", "theatrical": "2026-01-01", "digital": "2026-04-01", "poster": ""},
        "movie:5": {"primary": "2028-06-01", "theatrical": "2028-06-01", "digital": None, "poster": ""},
        "movie:7": {"primary": "2027-01-02", "theatrical": "2027-01-02", "digital": None, "poster": ""},
    }
    out = analytics.build_upcoming_movies(library, releases, DAY, "https://image.tmdb.org/t/p/w185")
    assert [(m["title"], m["date"], m["kind"]) for m in out] == [
        ("Theaters soon", "2027-01-08", "theatrical"),
        ("Digital next", "2027-02-10", "digital"),
        ("Only TMDB's date", "2027-03-05", None),
    ]
    assert out[1]["poster"] == "https://image.tmdb.org/t/p/w185/a.jpg" and out[0]["poster"] is None
    assert analytics.upcoming_movie_ids(library) == [1, 2, 3, 4, 5, 6]
    many = analytics.build_upcoming_movies([_planned(f"M{i:02}", i) for i in range(30)], {f"movie:{i}": {"primary": f"2027-02-{i + 1:02}"} for i in range(28)}, DAY, "")
    assert [m["title"] for m in many] == [f"M{i:02}" for i in range(10)], "the next ten only"


def test_upcoming_games_from_several_windows_without_doubles() -> None:
    first = calendar(("a", "Starfall Tactics", "2026-12-30"), ("b", "Rift Runners", "2027-01-07"), ("old", "Yesterday", "2026-12-29"))
    later = calendar(("b", "Rift Runners", "2027-01-07"), ("c", "Hollow Crown II", "2027-02-26"), ("d", "Too far", "2028-01-10"))
    out = analytics.build_upcoming_games([first, later, None, "x"], DAY, {"game:a": COVER})
    assert [(g["title"], g["date"], g["cover"]) for g in out] == [
        ("Starfall Tactics", "2026-12-30", COVER),
        ("Rift Runners", "2027-01-07", None),
        ("Hollow Crown II", "2027-02-26", None),
    ]
    many = calendar(*[(f"g{i}", f"Game {i:02}", f"2027-03-{i + 1:02}") for i in range(15)])
    assert [g["title"] for g in analytics.build_upcoming_games([many], DAY)] == [f"Game {i:02}" for i in range(10)], "the next ten only"
    assert len(analytics.steam_lookups([many], DAY)) == 10, "covers only for the games shown"
    wanted = analytics.steam_lookups([first, later], DAY)
    assert [(g["key"], g["titles"], g["year"]) for g in wanted] == [
        ("game:a", ["Starfall Tactics"], 2026), ("game:b", ["Rift Runners"], 2027), ("game:c", ["Hollow Crown II"], 2027),
    ]


# ------------------------------------------------------------------ Steam matching

def test_names_compare_without_case_marks_and_punctuation() -> None:
    assert normalize("Hollow Knight: Silksong™") == normalize("hollow knight silksong")
    assert normalize("Pokémon Legends: Z-A") == "pokemon legends z a"
    assert normalize("Ratchet & Clank") == normalize("Ratchet and Clank")
    assert normalize(None) == "" and normalize("") == ""


def test_a_cover_url_is_built_only_from_a_store_asset_of_the_same_app() -> None:
    assets = store_item(1867240, "x")["assets"]
    assert cover_url(1867240, assets) == COVER
    assert cover_url(1867240, {**assets, "library_capsule": None, "library_capsule_2x": "library_600x900_2x.jpg"}).endswith("/1867240/library_600x900_2x.jpg?t=1794488577")
    for bad in (
        {**assets, "asset_url_format": "steam/apps/999/${FILENAME}"},  # another app
        {**assets, "asset_url_format": "https://evil.example/${FILENAME}"},
        {**assets, "asset_url_format": "steam/apps/1867240/${FILENAME}?t=1&x=2"},
        {**assets, "library_capsule": "../../x.jpg"},
        {**assets, "library_capsule": "a/b/c.jpg"},
        {**assets, "library_capsule": "x.svg"},
        {**assets, "library_capsule": 5},
        {},
        None,
    ):
        assert cover_url(1867240, bad) is None, bad


def test_the_match_is_a_same_name_game_from_the_right_year() -> None:
    items = [store_item(10, "Prey", 2006), store_item(20, "Prey", 2017), store_item(30, "Prey", None)]
    assert pick_match([10, 20, 30], items, 2017)[0] == 20, "the closest year wins"
    assert pick_match([10, 30], items, 2017)[0] == 30, "no year at Steam: still the game, after a sure one"
    assert pick_match([10], items, 2017) is None, "a game of the same name eleven years earlier is not it"
    assert pick_match([10], items, None)[0] == 10
    assert pick_match([99], items, 2017) is None, "only the candidates the search returned"
    assert pick_match([10], [store_item(10, "Prey", 2006, assets={})], 2006) is None, "no cover: no match"
    assert pick_match([10], "x", 2006) is None


async def _covers(hass, aioclient_mock, search, items) -> SteamCovers:
    aioclient_mock.get(STEAM_SEARCH_URL, side_effect=search) if callable(search) else aioclient_mock.get(STEAM_SEARCH_URL, json=search)
    aioclient_mock.get(STEAM_ITEMS_URL, side_effect=items) if callable(items) else aioclient_mock.get(STEAM_ITEMS_URL, json=items)
    covers = SteamCovers(hass, async_get_clientsession(hass), "entry1")
    await covers.async_load()
    return covers


GAME = {"key": "game:b", "date": "2027-01-07", "titles": ["Rift Runners"], "year": 2027}


async def test_a_game_is_found_cached_and_looked_up_again_only_after_a_month(hass, aioclient_mock) -> None:
    search = {"total": 2, "items": [{"type": "app", "name": "Rift Runners Soundtrack", "id": 5}, {"type": "app", "name": "Rift Runners", "id": 1867240}]}
    seen: list[dict] = []

    async def items(method, url, data):
        seen.append(json.loads(url.query["input_json"]))
        return AiohttpClientMockResponse(method, url, json={"response": {"store_items": [store_item(1867240, "Rift Runners")]}})

    covers = await _covers(hass, aioclient_mock, search, items)
    await covers.async_lookup([GAME], DAY)
    assert covers.covers(["game:b", "game:x"]) == {"game:b": COVER}
    assert seen[0]["ids"] == [{"appid": 1867240}], "only the same-name result is asked about"
    assert seen[0]["data_request"] == {"include_assets": True, "include_release": True}

    before = aioclient_mock.call_count
    await covers.async_lookup([GAME], DAY + timedelta(days=29))
    assert aioclient_mock.call_count == before, "cached for a month"
    await covers.async_lookup([GAME], DAY + timedelta(days=30))
    assert aioclient_mock.call_count == before + 2

    await covers.async_flush()
    again = SteamCovers(hass, async_get_clientsession(hass), "entry1")
    await again.async_load()
    assert again.covers(["game:b"]) == {"game:b": COVER}, "kept across a restart"


async def test_a_game_steam_does_not_have_is_tried_again_after_a_week(hass, aioclient_mock) -> None:
    covers = await _covers(hass, aioclient_mock, {"total": 1, "items": [{"name": "Something Else", "id": 3}]}, {"response": {"store_items": []}})
    await covers.async_lookup([GAME], DAY)
    assert covers.covers(["game:b"]) == {}
    assert len(calls(aioclient_mock, STEAM_ITEMS_URL)) == 0, "no same-name result: nothing more to ask"
    n = aioclient_mock.call_count
    await covers.async_lookup([GAME], DAY + timedelta(days=6))
    assert aioclient_mock.call_count == n
    await covers.async_lookup([GAME], DAY + timedelta(days=7))
    assert aioclient_mock.call_count == n + 1


async def test_the_original_title_is_searched_when_the_title_finds_nothing(hass, aioclient_mock) -> None:
    async def search(method, url, data):
        found = [{"name": "Ōkami Hoshi", "id": 42}] if url.query["term"] == "Okami Hoshi" else []
        return AiohttpClientMockResponse(method, url, json={"total": len(found), "items": found})

    covers = await _covers(hass, aioclient_mock, search, {"response": {"store_items": [store_item(42, "Ōkami Hoshi")]}})
    await covers.async_lookup([{**GAME, "titles": ["Wolf Star", "Okami Hoshi"]}], DAY)
    assert list(covers.covers(["game:b"])) == ["game:b"]


async def test_steam_refusing_pauses_every_lookup_for_an_hour_and_records_nothing(hass, aioclient_mock) -> None:
    aioclient_mock.get(STEAM_SEARCH_URL, status=429)
    covers = SteamCovers(hass, async_get_clientsession(hass), "entry1")
    await covers.async_load()
    games = [{**GAME, "key": f"game:g{i}"} for i in range(4)]
    with freeze_time(TODAY) as frozen:
        await covers.async_lookup(games, DAY)
        assert aioclient_mock.call_count == 1, "the first refusal stops the run"
        assert covers.covers([g["key"] for g in games]) == {} and covers.stats()["looked_up"] == 0
        await covers.async_lookup(games, DAY)
        assert aioclient_mock.call_count == 1, "paused"
    # time.monotonic is not frozen by freezegun: move the pause instead
    covers._paused_until = 0
    await covers.async_lookup(games, DAY)
    assert aioclient_mock.call_count == 2


async def test_broken_answers_and_cache_entries_are_ignored(hass, aioclient_mock, hass_storage) -> None:
    hass_storage[steam.store_key("entry1")] = {
        "version": 1, "key": steam.store_key("entry1"),
        "data": {
            "game:ok": {"day": "2026-12-01", "cover": COVER},
            "game:evil": {"day": "2026-12-01", "cover": "https://evil.example/x.jpg"},
            "game:badday": {"day": "soon", "cover": None},
            "nope": {"day": "2026-12-01", "cover": None},
        },
    }
    for body in ("x", {"items": "x"}, {"items": [None, {"name": "Rift Runners", "id": "7"}, {"name": "Rift Runners", "id": True}]}):
        aioclient_mock.clear_requests()
        covers = await _covers(hass, aioclient_mock, body, {"response": "x"})
        assert set(covers._cache) == {"game:ok"}
        await covers.async_lookup([GAME, {**GAME, "key": "game:ok"}], DAY)
        assert covers.covers(["game:b"]) == {}


async def test_steam_requests_do_not_follow_redirects_and_send_no_key(hass, aioclient_mock) -> None:
    seen: list[tuple[str, dict]] = []
    real = aiohttp.ClientSession.get

    def spy(self, *args, **kwargs):
        if "steam" in str(args[0]):
            seen.append((str(args[0]), kwargs))
        return real(self, *args, **kwargs)

    covers = await _covers(hass, aioclient_mock, {"total": 1, "items": [{"name": "Rift Runners", "id": 1867240}]}, {"response": {"store_items": [store_item(1867240, "Rift Runners")]}})
    with patch.object(aiohttp.ClientSession, "get", spy):
        await covers.async_lookup([GAME], DAY)
    assert [u for u, _ in seen] == [STEAM_SEARCH_URL, STEAM_ITEMS_URL]
    assert all(k["allow_redirects"] is False for _, k in seen)
    assert all(KEY not in json.dumps(k, default=str) and TMDB_KEY not in json.dumps(k, default=str) for _, k in seen)


# ------------------------------------------------------------------ in Home Assistant

def _refract_with_games(aioclient_mock, by_start: dict[str, dict]) -> None:
    mock_refract(aioclient_mock)
    aioclient_mock._mocks = [m for m in aioclient_mock._mocks if not str(m.url).startswith(f"{API}/calendar")]

    async def answer(method, url, data):
        return AiohttpClientMockResponse(method, url, json=by_start.get(url.query["start"], {"data": [], "games": []}))

    aioclient_mock.get(f"{API}/calendar", side_effect=answer)


async def test_the_upcoming_games_sensor_lists_three_months_with_steam_covers(hass, aioclient_mock) -> None:
    _refract_with_games(aioclient_mock, {
        "2026-12-30": calendar(("a", "Starfall Tactics", "2026-12-30"), ("b", "Rift Runners", "2027-01-07")),
        "2027-01-30": calendar(("c", "Hollow Crown II", "2027-02-26")),
        "2027-03-02": calendar(("d", "Tidebound", "2027-03-20")),
    })
    aioclient_mock._mocks = [m for m in aioclient_mock._mocks if "steam" not in str(m.url)]

    async def search(method, url, data):
        found = [{"name": "Rift Runners", "id": 1867240}] if url.query["term"] == "Rift Runners" else []
        return AiohttpClientMockResponse(method, url, json={"total": len(found), "items": found})

    aioclient_mock.get(STEAM_SEARCH_URL, side_effect=search)
    aioclient_mock.get(STEAM_ITEMS_URL, json={"response": {"store_items": [store_item(1867240, "Rift Runners")]}})
    entry = make_entry(hass)
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
    state = hass.states.get("sensor.refract_codex_upcoming_games")
    assert state.state == "4"
    assert state.attributes["games"] == [
        {"title": "Starfall Tactics", "date": "2026-12-30", "cover": None},
        {"title": "Rift Runners", "date": "2027-01-07", "cover": COVER},
        {"title": "Hollow Crown II", "date": "2027-02-26", "cover": None},
        {"title": "Tidebound", "date": "2027-03-20", "cover": None},
    ]
    starts = sorted(c[1].query["start"] for c in calls(aioclient_mock, f"{API}/calendar"))
    assert len(starts) == 12 and starts[:3] == ["2026-12-30", "2027-01-30", "2027-03-02"] and starts[-1] == "2027-12-06", "a year ahead"
    diag = await get_diagnostics(hass, entry)
    assert diag["upcoming"] == {"movies": None, "games": 4, "episodes": 0} and diag["steam"]["found"] == 1
    assert len(calls(aioclient_mock, STEAM_SEARCH_URL)) == 4, "four games, four at most a refresh"


async def test_the_later_windows_are_read_every_six_hours_and_a_failure_is_not_a_failed_update(hass, aioclient_mock) -> None:
    starts: list[str] = []

    async def answer(method, url, data):
        starts.append(url.query["start"])
        if url.query["start"] != "2026-12-30" and len(starts) > 12:
            return AiohttpClientMockResponse(method, url, status=500)
        return AiohttpClientMockResponse(method, url, json=calendar(("c", "Hollow Crown II", "2027-02-26")) if url.query["start"] == "2027-01-30" else {"data": [], "games": []})

    mock_refract(aioclient_mock)
    aioclient_mock._mocks = [m for m in aioclient_mock._mocks if not str(m.url).startswith(f"{API}/calendar")]
    aioclient_mock.get(f"{API}/calendar", side_effect=answer)
    entry = make_entry(hass, {CONF_STEAM_COVERS: False})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        assert len(starts) == 12
        await coordinator.async_refresh()
        assert starts[12:] == ["2026-12-30"], "the later windows are not read again within six hours"
        # six hours on: read again, and they fail
        coordinator._later_calendar = (0.0, *coordinator._later_calendar[1:])
        await coordinator.async_refresh()
    assert coordinator.last_update_success, "the rest of the card does not depend on them"
    assert [g["title"] for g in hass.states.get("sensor.refract_codex_upcoming_games").attributes["games"]] == ["Hollow Crown II"], "what was read before is kept"
    assert not calls(aioclient_mock, STEAM_SEARCH_URL), "Steam covers turned off: Steam is never asked"


async def test_the_upcoming_movies_sensor_needs_tmdb_and_uses_the_first_release_anywhere(hass, aioclient_mock) -> None:
    hass.config.country = "CY"  # TMDB hardly ever has Cypriot dates: the home country plays no part
    mock_refract(aioclient_mock)
    aioclient_mock.get(f"{TMDB}/movie/999001", json=tmdb_release(999001, "2027-01-08", ("US", 3, "2027-01-08"), ("GB", 3, "2027-01-15"), ("GB", 4, "2027-03-01")))
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
    state = hass.states.get("sensor.refract_codex_upcoming_movies")
    assert state.state == "1"
    assert state.attributes["movies"] == [
        {"title": "Planned Movie", "date": "2027-01-08", "kind": "theatrical", "poster": "https://image.tmdb.org/t/p/w185/p999001.jpg", "backdrop": None, "tmdb_id": 999001}
    ]
    asked = [c for c in calls(aioclient_mock, f"{TMDB}/movie/999001") if c[1].query.get("append_to_response") == "release_dates"]
    assert len(asked) == 1
    diag = entry.runtime_data.coordinator.tmdb.stats()
    assert diag["releases"] == 1


async def test_without_tmdb_there_is_no_upcoming_movies_sensor(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    assert hass.states.get("sensor.refract_codex_upcoming_movies") is None
    assert hass.states.get("sensor.refract_codex_upcoming_games").state == "0"


async def test_release_days_are_looked_up_again_after_three_days_and_dropped_with_the_movie(hass, aioclient_mock) -> None:
    from custom_components.refract.tmdb import TmdbClient

    aioclient_mock.get(re.compile(rf"{re.escape(TMDB)}/movie/\d+"), json=tmdb_release(1, "2027-01-08", ("US", 3, "2027-01-08")))
    tmdb = TmdbClient(hass, async_get_clientsession(hass), TMDB_KEY, "entry1")
    await tmdb.async_load()
    got = await tmdb.async_releases([1, 2], "US", DAY)
    assert set(got) == {"movie:1", "movie:2"} and aioclient_mock.call_count == 2
    await tmdb.async_releases([1, 2], "US", DAY + timedelta(days=2))
    assert aioclient_mock.call_count == 2
    await tmdb.async_releases([1, 2], "US", DAY + timedelta(days=3))
    assert aioclient_mock.call_count == 4
    await tmdb.async_releases([1, 2], "DE", DAY + timedelta(days=3))
    assert aioclient_mock.call_count == 6, "another country: asked again"
    got = await tmdb.async_releases([1], "de", DAY + timedelta(days=3))
    assert set(got) == {"movie:1"} and "movie:2" not in tmdb._releases, "off the watchlist: dropped"
    await tmdb.async_releases([1], "not a country", DAY + timedelta(days=3))
    assert tmdb._releases["movie:1"]["region"] == "*"
    # out everywhere: never asked again
    n = aioclient_mock.call_count
    await tmdb.async_releases([1], "*", DAY + timedelta(days=400))
    assert aioclient_mock.call_count == n


async def test_removing_the_account_removes_the_steam_cache(hass, aioclient_mock, hass_storage) -> None:
    mock_refract(aioclient_mock)
    entry = make_entry(hass)
    await setup_entry(hass, entry)
    hass_storage[steam.store_key(entry.entry_id)] = {"version": 1, "key": steam.store_key(entry.entry_id), "data": {}}
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert steam.store_key(entry.entry_id) not in hass_storage


# ------------------------------------------------------------------ wide pictures and movies out now

def test_movies_are_out_now_for_two_weeks_after_they_came_to_cinemas() -> None:
    ago = lambda n: (DAY - timedelta(days=n)).isoformat()  # noqa: E731
    releases = {
        "movie:1": {"theatrical": ago(13), "primary": ago(13), "digital": None, "poster": "/p.jpg", "backdrop": "/b.jpg"},
        "movie:2": {"theatrical": ago(14), "primary": ago(14), "digital": None, "poster": ""},  # two weeks: gone
        "movie:3": {"theatrical": ago(0), "primary": ago(0), "digital": None, "poster": ""},  # today: still in the upcoming list
        "movie:4": {"theatrical": None, "primary": ago(2), "digital": ago(2), "poster": ""},  # only released at home
        "movie:5": {"theatrical": None, "primary": ago(1), "digital": None, "poster": "bad", "backdrop": "bad"},
        "movie:6": {"theatrical": ago(3), "primary": ago(3), "digital": None, "poster": ""},
    }
    library = [_planned(f"M{i}", i) for i in range(1, 8)] + [_planned("M1", 1)]
    library[5]["status"] = "completed"
    out = analytics.build_out_now_movies(library, releases, DAY, "https://p", "https://b")
    assert [(m["title"], m["date"], m["kind"]) for m in out] == [("M5", ago(1), None), ("M1", ago(13), "theatrical")]
    assert (out[1]["poster"], out[1]["backdrop"], out[0]["poster"], out[0]["backdrop"]) == ("https://p/p.jpg", "https://b/b.jpg", None, None)
    assert "M3" in [m["title"] for m in analytics.build_upcoming_movies(library, releases, DAY, "")]


async def test_the_sensor_has_the_wide_picture_and_the_movies_out_now(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    aioclient_mock.get(f"{TMDB}/movie/999001", json={**tmdb_release(999001, "2027-01-08", ("US", 3, "2027-01-08")), "backdrop_path": "/wide.jpg"})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    with freeze_time(TODAY) as clock:
        await setup_entry(hass, entry)
        state = hass.states.get("sensor.refract_codex_upcoming_movies")
        assert state.attributes["movies"][0]["backdrop"] == "https://image.tmdb.org/t/p/w780/wide.jpg"
        assert state.attributes["out_now"] == []
        clock.move_to("2027-01-10 12:00:00+00:00")
        await entry.runtime_data.coordinator.async_refresh()
        await hass.async_block_till_done()
        state = hass.states.get("sensor.refract_codex_upcoming_movies")
        assert state.state == "0" and [m["title"] for m in state.attributes["out_now"]] == ["Planned Movie"]


async def test_an_entry_cached_without_the_wide_picture_is_asked_again_once(hass, aioclient_mock, hass_storage) -> None:
    from custom_components.refract.tmdb import TmdbClient

    old = {"primary": "2026-01-01", "theatrical": "2026-01-01", "digital": None, "poster": "", "region": "*", "day": DAY.isoformat()}
    hass_storage[f"{DOMAIN}_tmdb_releases_entry1"] = {"version": 1, "data": {"movie:1": old}}
    aioclient_mock.get(re.compile(rf"{re.escape(TMDB)}/movie/\d+"), json=tmdb_release(1, "2026-01-01", ("US", 3, "2026-01-01")))
    tmdb = TmdbClient(hass, async_get_clientsession(hass), TMDB_KEY, "entry1")
    await tmdb.async_load()
    assert "movie:1" in tmdb._releases
    await tmdb.async_releases([1], "*", DAY)
    await tmdb.async_releases([1], "*", DAY)
    assert aioclient_mock.call_count == 1
