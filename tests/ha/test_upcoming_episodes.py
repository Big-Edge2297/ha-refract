"""The "Upcoming episodes" sensor: lines from Refract's calendar, wide pictures from TMDB."""

from __future__ import annotations

import re
from datetime import timedelta, timezone
from zoneinfo import ZoneInfo

from freezegun import freeze_time

from homeassistant.helpers.aiohttp_client import async_get_clientsession

from custom_components.refract import analytics
from custom_components.refract.const import CONF_TMDB_API_KEY, DOMAIN
from custom_components.refract.tmdb import TmdbClient, async_remove_caches

from .conftest import mock_refract, mock_tmdb, setup_entry
from .refract_data import API, TMDB, TMDB_KEY
from .test_release_0_15 import DAY, TODAY, calls, get_diagnostics, make_entry

NICOSIA = ZoneInfo("Asia/Nicosia")


def ep(show: str, tmdb: int | None, season: int, number: int, day: str, at: str | None = None) -> dict:
    return {
        "show": {"type": "show", "title": show, "ids": {"tmdb": tmdb}},
        "episode": {"season": season, "number": number}, "name": f"Episode {number}", "air_date": day,
        "air_time": {"kind": "instant", "at": at} if at else None,
    }


def test_a_season_out_on_one_day_is_one_line_and_the_day_is_local() -> None:
    lines = analytics.upcoming_episode_lines([
        {"data": [ep("Three", 1, 2, n, "2027-01-14", "2027-01-14T08:00:00Z") for n in (2, 1, 3)]},
        {"data": [ep("Late", 2, 1, 4, "2027-01-05", "2027-01-06T02:00:00Z"), ep("No time", None, 3, 10, "2027-01-05"), ep("Three", 1, 2, 3, "2027-01-14", "2027-01-14T08:00:00Z")]},
        {"data": [ep("Old", 3, 1, 1, "2026-12-29"), ep("Bad time", 4, 1, 1, "2027-01-07", "soon"), ep("Far", 5, 1, 1, "2028-02-01")]},
        None,
    ], DAY, NICOSIA)
    assert [(e["show"], e["date"], e["first"], e["last"], e["count"], e["air_at"]) for e in lines] == [
        ("No time", "2027-01-05", 10, 10, 1, None),
        ("Late", "2027-01-06", 4, 4, 1, "2027-01-06T04:00:00+02:00"),
        ("Bad time", "2027-01-07", 1, 1, 1, None),
        ("Three", "2027-01-14", 1, 3, 3, "2027-01-14T10:00:00+02:00"),
    ]


def test_an_episode_after_midnight_stays_on_its_day_when_refract_no_longer_lists_it() -> None:
    late = {"data": [ep("Late", 2, 1, 4, "2026-12-29", "2026-12-30T02:00:00Z"), ep("Moved", 3, 1, 1, "2026-12-30")]}
    before = analytics.upcoming_episode_lines([late], DAY - timedelta(days=1), NICOSIA)
    now = [{"data": [ep("Moved", 3, 1, 1, "2027-01-20")]}]
    lines = analytics.upcoming_episode_lines(now, DAY, NICOSIA, before)
    assert [(e["show"], e["date"]) for e in lines] == [("Late", "2026-12-30"), ("Moved", "2027-01-20")]
    assert [e["show"] for e in analytics.upcoming_episode_lines(now, DAY + timedelta(days=1), NICOSIA, lines)] == ["Moved"]


def test_later_seasons_are_listed_apart() -> None:
    day = lambda n: (DAY + timedelta(days=n)).isoformat()  # noqa: E731
    data = [ep("Weekly", 1, 1, n, day(n)) for n in range(1, 26)] + [ep("New", 2, 3, 1, day(40)), ep("Special", 3, 0, 1, day(41)), ep("First", 4, 1, 1, day(2))]
    episodes, seasons = analytics.build_upcoming_episodes(analytics.upcoming_episode_lines([{"data": data}], DAY, timezone.utc))
    assert len(episodes) == 20 and "First" in [e["show"] for e in episodes]
    assert [e["show"] for e in seasons] == ["New"], "not the ones already listed, and no specials"


def _calendar(aioclient_mock, *episodes: dict) -> None:
    aioclient_mock._mocks = [m for m in aioclient_mock._mocks if not str(m.url).startswith(f"{API}/calendar")]
    aioclient_mock.get(re.compile(rf"{re.escape(API)}/calendar.*start=2026-12-30.*"), json={"data": list(episodes), "games": []})
    aioclient_mock.get(f"{API}/calendar", json={"data": [], "games": []})


async def test_the_sensor_has_the_lines_with_a_wide_picture(hass, aioclient_mock) -> None:
    await hass.config.async_set_time_zone("Asia/Nicosia")
    mock_refract(aioclient_mock)
    _calendar(aioclient_mock, ep("Lupin", 96677, 4, 1, "2027-01-08", "2027-01-08T08:00:00Z"), ep("Lupin", 96677, 4, 2, "2027-01-08", "2027-01-08T08:00:00Z"), ep("Unknown", None, 1, 2, "2027-01-09"))
    aioclient_mock.get(f"{TMDB}/tv/96677", json={"id": 96677, "backdrop_path": "/wide.jpg", "poster_path": "/p.jpg"})
    mock_tmdb(aioclient_mock)
    entry = make_entry(hass, {CONF_TMDB_API_KEY: TMDB_KEY})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        diag = await get_diagnostics(hass, entry)
    state = hass.states.get("sensor.refract_codex_upcoming_episodes")
    assert state.state == "3" and state.attributes["new_seasons"] == []
    assert state.attributes["episodes"] == [
        {"show": "Lupin", "season": 4, "first": 1, "last": 2, "count": 2, "date": "2027-01-08", "air_at": "2027-01-08T10:00:00+02:00", "tmdb_id": 96677, "backdrop": "https://image.tmdb.org/t/p/w780/wide.jpg"},
        {"show": "Unknown", "season": 1, "first": 2, "last": 2, "count": 1, "date": "2027-01-09", "air_at": None, "tmdb_id": None, "backdrop": None},
    ]
    assert diag["upcoming"]["episodes"] == 2 and diag["tmdb"]["backdrops"] == 1
    assert len(calls(aioclient_mock, f"{API}/calendar")) == 12, "no requests on top of the ones for the games"


async def test_without_tmdb_the_lines_have_no_picture(hass, aioclient_mock) -> None:
    mock_refract(aioclient_mock)
    _calendar(aioclient_mock, ep("Lupin", 96677, 4, 1, "2027-01-08"))
    with freeze_time(TODAY):
        await setup_entry(hass, make_entry(hass))
    assert hass.states.get("sensor.refract_codex_upcoming_episodes").attributes["episodes"][0]["backdrop"] is None
    assert not calls(aioclient_mock, TMDB)


async def _client(hass) -> TmdbClient:
    tmdb = TmdbClient(hass, async_get_clientsession(hass), TMDB_KEY, "entry1")
    await tmdb.async_load()
    return tmdb


async def test_a_picture_is_asked_again_after_a_month_and_sooner_when_there_was_none(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{TMDB}/tv/1", json={"id": 1, "backdrop_path": "/a.jpg"})
    aioclient_mock.get(f"{TMDB}/tv/2", json={"id": 2, "backdrop_path": "https://evil.example/x.jpg"})
    aioclient_mock.get(f"{TMDB}/tv/3", status=404)
    tmdb = await _client(hass)
    asked = lambda: sorted(str(c[1].path)[-1] for c in aioclient_mock.mock_calls)  # noqa: E731
    assert await tmdb.async_backdrops([1, 2, 3, 1], DAY) == {1: "https://image.tmdb.org/t/p/w780/a.jpg"}
    assert asked() == ["1", "2", "3"]
    await tmdb.async_backdrops([1, 2, 3], DAY + timedelta(days=2))
    assert asked() == ["1", "2", "3"]
    await tmdb.async_backdrops([1, 2, 3], DAY + timedelta(days=3))
    assert asked() == ["1", "2", "2", "3", "3"]
    await tmdb.async_backdrops([1], DAY + timedelta(days=30))
    assert asked() == ["1", "1", "2", "2", "3", "3"] and list(tmdb._backdrops) == ["1"], "shows no longer listed are dropped"


async def test_a_failed_lookup_keeps_the_old_picture(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{TMDB}/tv/1", status=500)
    tmdb = await _client(hass)
    tmdb._backdrops = {"1": {"backdrop": "/a.jpg", "day": "2026-01-01"}}
    assert await tmdb.async_backdrops([1], DAY) == {1: "https://image.tmdb.org/t/p/w780/a.jpg"}


async def test_the_picture_cache_is_checked_kept_and_deleted_with_the_account(hass, aioclient_mock, hass_storage) -> None:
    key = f"{DOMAIN}_tmdb_backdrops_entry1"
    good = {"backdrop": "/a.jpg", "day": DAY.isoformat()}
    hass_storage[key] = {"version": 1, "key": key, "data": {"1": good, "2": {"backdrop": "javascript:x", "day": DAY.isoformat()}, "x": good, "3": "bad"}}
    tmdb = await _client(hass)
    assert tmdb._backdrops == {"1": good}
    await tmdb.async_backdrops([], DAY)
    await tmdb.async_flush()
    assert hass_storage[key]["data"] == {}
    await async_remove_caches(hass, "entry1", last_entry=False)
    assert key not in hass_storage
