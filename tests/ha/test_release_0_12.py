"""0.12.0: game releases in the calendar, games and binges in the wraps, and the changes feed."""

from __future__ import annotations

from datetime import datetime, timedelta
from unittest.mock import patch

from freezegun import freeze_time
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from homeassistant.config_entries import ConfigEntryState
from homeassistant.util import dt as dt_util

from custom_components.refract.const import FEED_PAUSE_MINUTES, FEED_REFRESH_GAP_SECONDS
from custom_components.refract.diagnostics import async_get_config_entry_diagnostics

from .conftest import mock_refract, setup_entry
from .refract_data import API, page

TODAY = "2026-11-14 12:00:00+00:00"
ELDEN = {"type": "game", "ids": {"refract": "g-1", "rmdb": None}, "title": "Elden Ring", "original_title": None, "year": 2022}
HADES = {"type": "game", "ids": {"refract": "g-2", "rmdb": "x"}, "title": "Hades II", "original_title": None, "year": 2026}
CALENDAR = {
    "start": "2026-11-14", "end": "2026-12-14", "timezone": "Asia/Nicosia", "data": [],
    "games": [{"game": HADES, "release_date": "2026-11-20"}, {"game": {**ELDEN, "title": None}, "release_date": "2026-11-21"}],
}


def session(game, day, minutes):
    return {"id": f"s-{day}-{minutes}", "game": game, "played_at": {"local": day, "tz": None}, "minutes": minutes, "source": "logged", "platform": None, "store": None}


SESSIONS = [session(ELDEN, "2026-10-03", 120), session(ELDEN, "2026-10-04", 60), session(HADES, "2026-10-04", 30), session(HADES, "2026-11-02", 45)]


def gets(mock, path: str) -> int:
    return sum(1 for c in mock.mock_calls if c[0] == "GET" and str(c[1]).split("?")[0] == f"{API}{path}")


async def poll(hass, coordinator) -> None:
    """One look at the feed, then past the coordinator's 10 s refresh cooldown, so a refresh it asked for runs."""
    await coordinator.async_poll_changes()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=11))
    await hass.async_block_till_done()


def coordinator_of(entry):
    return entry.runtime_data.coordinator


class Clock:
    """time.monotonic inside the coordinator, moved by hand."""

    def __init__(self) -> None:
        self.now = 10_000.0

    def __call__(self) -> float:
        return self.now


# ------------------------------------------------------------------ calendar


async def test_planned_game_releases_are_all_day_events_in_the_calendar(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock, **{"/calendar": CALENDAR})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        start = dt_util.as_utc(datetime(2026, 11, 14, tzinfo=dt_util.DEFAULT_TIME_ZONE))
        events = await hass.services.async_call(
            "calendar", "get_events",
            {"entity_id": "calendar.refract_codex_upcoming_releases", "start_date_time": start, "end_date_time": start + timedelta(days=14)},
            blocking=True, return_response=True,
        )
    found = events["calendar.refract_codex_upcoming_releases"]["events"]
    assert [(e["summary"], e["start"], e["description"]) for e in found] == [("Hades II", "2026-11-20", "Game release")]
    state = hass.states.get("calendar.refract_codex_upcoming_releases")
    assert state.attributes["message"] == "Hades II" and state.attributes["all_day"] is True


async def test_the_airing_this_week_sensor_still_counts_episodes_only(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock, **{"/calendar": CALENDAR})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
    assert hass.states.get("sensor.refract_codex_airing_this_week").state == "0"


# ------------------------------------------------------------------- wraps


async def test_the_wraps_carry_play_time_and_the_longest_binge(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock, **{"/games/sessions": page(SESSIONS)})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
    attrs = hass.states.get("sensor.refract_codex_monthly_wrap").attributes
    november, october = attrs["months"]
    assert october["games"] == {"minutes": 210, "sessions": 3, "games": 2, "top": [{"title": "Elden Ring", "minutes": 180}, {"title": "Hades II", "minutes": 30}]}
    assert november["games"]["minutes"] == 45
    assert "binge" not in october, "one episode a day is not a binge"
    year = attrs["years"][0]
    assert year["games"]["minutes"] == 255 and year["games"]["games"] == 2


async def test_without_game_sessions_the_wraps_are_as_before(hass, refract_api, entry) -> None:
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
    for month in hass.states.get("sensor.refract_codex_monthly_wrap").attributes["months"]:
        assert "games" not in month


async def test_a_refract_without_game_sessions_still_loads(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/games/sessions", status=404, json={"code": "NOT_FOUND"})
    mock_refract(aioclient_mock)
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED
    assert hass.states.get("sensor.refract_codex_monthly_wrap").state == "4"


# --------------------------------------------------------------- the feed


async def test_no_change_means_no_refresh(hass, refract_api, entry) -> None:
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        before = gets(refract_api, "/me")
        clock.now += 600
        await poll(hass, coordinator_of(entry))
    assert gets(refract_api, "/changes") >= 1
    assert gets(refract_api, "/me") == before


async def test_a_change_refreshes_and_a_second_one_soon_after_waits(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes", json={"data": [{"type": "library_item", "action": "upsert"}], "next_cursor": "c1", "has_more": False})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = coordinator_of(entry)
        before = gets(aioclient_mock, "/me")
        clock.now += FEED_REFRESH_GAP_SECONDS + 1
        await poll(hass, coordinator)
        assert gets(aioclient_mock, "/me") == before + 1, "a change refreshes"
        clock.now += 30
        await poll(hass, coordinator)
        assert gets(aioclient_mock, "/me") == before + 1, "too soon: the change waits"
        assert coordinator.feed_status["pending"] is True
        clock.now += FEED_REFRESH_GAP_SECONDS
        await poll(hass, coordinator)
        assert gets(aioclient_mock, "/me") == before + 2, "and is picked up on a later poll"
    assert coordinator._cursor == "c1"


async def test_a_new_watch_reads_the_history_again_but_not_on_every_change(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes", json={"data": [{"type": "episode_watch", "action": "upsert"}], "next_cursor": "c1", "has_more": False})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = coordinator_of(entry)
        history = gets(aioclient_mock, "/history/episodes")
        clock.now += FEED_REFRESH_GAP_SECONDS + 1
        await poll(hass, coordinator)
        assert gets(aioclient_mock, "/history/episodes") == history, "the history was read moments ago"
        coordinator._history["at"] -= timedelta(minutes=11)
        clock.now += FEED_REFRESH_GAP_SECONDS + 1
        await poll(hass, coordinator)
        assert gets(aioclient_mock, "/history/episodes") == history + 1


async def test_an_expired_cursor_reads_everything_again_with_a_new_head(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes", status=410, json={"code": "SYNC_RESET_REQUIRED"})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        heads, history = gets(aioclient_mock, "/changes/head"), gets(aioclient_mock, "/history/episodes")
        clock.now += FEED_REFRESH_GAP_SECONDS + 1
        await poll(hass, coordinator_of(entry))
    assert gets(aioclient_mock, "/changes/head") == heads + 1
    assert gets(aioclient_mock, "/history/episodes") == history + 1


async def test_a_switched_off_feed_pauses_and_the_integration_works_on(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes/head", status=503, json={"code": "FEED_OFF"})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        assert entry.state is ConfigEntryState.LOADED
        coordinator = coordinator_of(entry)
        assert coordinator.feed_status == {"active": False, "paused": True, "pending": False}
        await coordinator.async_poll_changes()
        assert gets(aioclient_mock, "/changes") == 0
        await coordinator.async_refresh()
        assert gets(aioclient_mock, "/changes/head") == 1, "not asked again while paused"
        clock.now += FEED_PAUSE_MINUTES * 60 + 1
        await coordinator.async_refresh()
        assert gets(aioclient_mock, "/changes/head") == 2


async def test_a_hostile_cursor_pauses_the_feed(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes", json={"data": [], "next_cursor": "../me?x=1", "has_more": False})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = coordinator_of(entry)
        await coordinator.async_poll_changes()
    assert coordinator._cursor == "c0" and coordinator.feed_status["paused"] is True


async def test_a_rate_limit_pauses_the_feed_for_retry_after(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes", status=429, headers={"Retry-After": "300"}, json={"code": "RATE_LIMITED"})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = coordinator_of(entry)
        await coordinator.async_poll_changes()
        assert coordinator.feed_status["paused"] is True
        clock.now += 301
        assert coordinator.feed_status["paused"] is False


async def test_many_pages_of_changes_are_read_in_one_poll_up_to_a_limit(hass, aioclient_mock, entry) -> None:
    from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse

    n = {"page": 0}

    async def pages(method, url, data):
        n["page"] += 1
        return AiohttpClientMockResponse(method, url, json={"data": [], "next_cursor": f"c{n['page']}", "has_more": True})

    aioclient_mock.get(f"{API}/changes", side_effect=pages)
    mock_refract(aioclient_mock)
    with patch("custom_components.refract.coordinator.time.monotonic", Clock()):
        await setup_entry(hass, entry)
        await poll(hass, coordinator_of(entry))
    assert gets(aioclient_mock, "/changes") == 10


async def test_a_cursor_that_does_not_move_pauses_the_feed(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/changes", json={"data": [], "next_cursor": "c9", "has_more": True})
    mock_refract(aioclient_mock)
    with patch("custom_components.refract.coordinator.time.monotonic", Clock()):
        await setup_entry(hass, entry)
        coordinator = coordinator_of(entry)
        await poll(hass, coordinator)
        assert gets(aioclient_mock, "/changes") == 2, "the second page brought the same cursor back"
        assert coordinator.feed_status["paused"] is True
        await poll(hass, coordinator)
    assert gets(aioclient_mock, "/changes") == 2, "and the next minutes don't ask again"


async def test_the_feed_runs_every_minute_and_stops_on_unload(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=61))
    await hass.async_block_till_done()
    assert gets(refract_api, "/changes") == 1
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=200))
    await hass.async_block_till_done()
    assert gets(refract_api, "/changes") == 1


async def test_the_changes_request_asks_for_games_too(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    await coordinator_of(entry).async_poll_changes()
    call = next(c for c in refract_api.mock_calls if c[0] == "GET" and str(c[1]).startswith(f"{API}/changes?"))
    assert call[1].query["include"] == "games" and call[1].query["cursor"] == "c0"


async def test_diagnostics_show_the_feed_and_the_play_sessions(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock, **{"/games/sessions": page(SESSIONS)})
    await setup_entry(hass, entry)
    diag = await async_get_config_entry_diagnostics(hass, entry)
    assert diag["coordinator"]["changes_feed"]["active"] is True
    assert diag["coordinator"]["watch_history"]["game_sessions"] == 4


async def test_the_calendar_is_called_upcoming_releases_and_an_existing_one_keeps_its_entity_id(hass, refract_api, entry) -> None:
    from homeassistant.helpers import entity_registry as er

    reg = er.async_get(hass)
    entry.add_to_hass(hass)
    old = reg.async_get_or_create(
        "calendar", "refract", f"{entry.unique_id or entry.entry_id}_calendar", config_entry=entry, suggested_object_id="refract_codex_upcoming_episodes"
    )
    await setup_entry(hass, entry)
    state = hass.states.get(old.entity_id)
    assert old.entity_id == "calendar.refract_codex_upcoming_episodes"
    assert state is not None and state.attributes["friendly_name"].endswith("Upcoming releases")
    assert hass.states.get("calendar.refract_codex_upcoming_releases") is None
