"""0.14.0: the fixes of the full review (A bugs, B behaviour, C performance)."""

from __future__ import annotations

import re
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from freezegun import freeze_time
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse

from homeassistant.config_entries import ConfigEntryState
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util import dt as dt_util

from custom_components.refract import analytics
from custom_components.refract.api import RefractApiClient, RefractRequestError
from custom_components.refract.const import CONF_API_KEY, CONF_TMDB_API_KEY, DOMAIN
from custom_components.refract.sensor import RefractSensor, _when

from .conftest import mock_refract, setup_entry
from .refract_data import API, EPISODES, KEY, LIBRARY, ME, TMDB_KEY, page

TODAY = "2026-11-14 12:00:00+00:00"


def gets(mock, path: str) -> int:
    return sum(1 for c in mock.mock_calls if c[0] == "GET" and str(c[1]).split("?")[0] == f"{API}{path}")


def drop(mock, path: str) -> None:
    """Forget the mocked answer of one path, so the test can register another."""
    mock._mocks[:] = [m for m in mock._mocks if str(m._url).split("?")[0] != f"{API}{path}"]


class Clock:
    def __init__(self) -> None:
        self.now = 10_000.0

    def __call__(self) -> float:
        return self.now


# ======================================================================== A1: history failures


async def test_a_failing_history_read_waits_before_the_next_try_and_does_not_flood_refract(hass, aioclient_mock, entry) -> None:
    """The reviewer's case: one watch arrives through the feed while the history endpoint fails. Before
    0.14.0 the waiting watch started a full read every 2 minutes for as long as the history failed
    (26 library reads in an hour, against 4 when it works)."""
    sent = {"n": 0}

    async def one_watch(method, url, data):
        sent["n"] += 1
        change = [{"type": "episode_watch", "action": "upsert"}] if sent["n"] == 1 else []
        return AiohttpClientMockResponse(method, url, json={"data": change, "next_cursor": f"c{sent['n']}", "has_more": False})

    aioclient_mock.get(f"{API}/changes", side_effect=one_watch)
    mock_refract(aioclient_mock)
    clock = Clock()
    with freeze_time(TODAY) as frozen, patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        drop(aioclient_mock, "/history/episodes")
        aioclient_mock.get(f"{API}/history/episodes", status=500, json={"code": "INTERNAL"})
        library_before = gets(aioclient_mock, "/library")
        with patch.object(coordinator, "async_request_refresh", coordinator.async_refresh):
            for minute in range(60):  # one simulated hour of minute polls, and the 15-minute refreshes
                frozen.tick(60)
                clock.now += 60
                await coordinator.async_poll_changes()
                if minute % 15 == 14:
                    await coordinator.async_refresh()
        reads = gets(aioclient_mock, "/library") - library_before
        history_reads = gets(aioclient_mock, "/history/episodes")
    assert coordinator.last_update_success, "a failed history keeps the last copy; the rest still updates"
    # the watch: one refresh; the waiting watch: a try after 10, 20 and 40 minutes at most; the schedule: 4
    assert reads <= 1 + 3 + 4, reads
    assert history_reads <= 1 + 3 + 1, history_reads


async def test_a_rate_limited_history_waits_for_retry_after(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    with freeze_time(TODAY) as frozen:
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        drop(aioclient_mock, "/history/episodes")
        aioclient_mock.get(f"{API}/history/episodes", status=429, headers={"Retry-After": "1800"}, json={"code": "RATE_LIMITED"})
        coordinator._history_stale = True
        await coordinator.async_refresh()
        assert coordinator.last_update_success
        tried = gets(aioclient_mock, "/history/episodes")
        coordinator._history_stale = True
        frozen.tick(timedelta(minutes=29))
        await coordinator.async_refresh()
        assert gets(aioclient_mock, "/history/episodes") == tried, "Retry-After (30 min) beats the 10-minute wait"
        frozen.tick(timedelta(minutes=2))
        await coordinator.async_refresh()
        assert gets(aioclient_mock, "/history/episodes") == tried + 1


async def test_after_the_history_works_again_the_wait_starts_from_ten_minutes(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    with freeze_time(TODAY) as frozen:
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        drop(aioclient_mock, "/history/episodes")
        aioclient_mock.get(f"{API}/history/episodes", status=500, json={})
        for _ in range(3):
            coordinator._history_stale = True
            frozen.tick(timedelta(hours=1))
            await coordinator.async_refresh()
        assert coordinator._history_failures == 3
        drop(aioclient_mock, "/history/episodes")
        aioclient_mock.get(f"{API}/history/episodes", json=page(EPISODES))
        frozen.tick(timedelta(hours=1))
        coordinator._history_stale = True
        await coordinator.async_refresh()
        assert coordinator._history_failures == 0 and coordinator._history_next_try is None


async def test_without_history_nothing_waits_for_it(hass, refract_api) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id="user-1", title="Codex", data={CONF_API_KEY: KEY}, options={"fetch_history": False})
    entry.add_to_hass(hass)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    coordinator.invalidate_history()
    await coordinator.async_refresh()
    assert coordinator._history_feed_stale is False, "a history that isn't read can't be waited for"
    await hass.config_entries.async_unload(entry.entry_id)


async def test_list_pages_share_a_budget_of_80_a_minute(hass, aioclient_mock) -> None:
    """A big library and a long history in one refresh: all their pages count against one budget."""
    n = {"page": 0}

    def pages(count):
        seen = {"n": 0}

        async def answer(method, url, data):
            n["page"] += 1
            seen["n"] += 1
            return AiohttpClientMockResponse(method, url, json={"data": [{"n": n["page"]}], "next_cursor": f"p{n['page']}", "has_more": seen["n"] < count})

        return answer

    aioclient_mock.get(f"{API}/library", side_effect=pages(40))  # the most the library reads
    aioclient_mock.get(f"{API}/history/episodes", side_effect=pages(60))
    clock = Clock()
    waits: list[float] = []

    async def sleep(seconds):
        waits.append(seconds)
        clock.now += seconds

    client = RefractApiClient(async_get_clientsession(hass), KEY)
    with patch("custom_components.refract.api.monotonic", clock), patch("custom_components.refract.api.asyncio.sleep", sleep):
        await client.get_library()  # 40 pages, no wait
        assert waits == []
        await client.get_episode_history()  # 60 more: the 81st page waits for the first minute to end
    # the first 80 went out at once (a fake clock that doesn't move); page 81 waited the minute out, and the
    # 19 after it fit in the new minute
    assert waits == [pytest.approx(60)]
    assert n["page"] == 100


async def test_small_accounts_never_wait(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/library", json={"data": [{"a": 1}], "next_cursor": None, "has_more": False})
    sleep = AsyncMock()
    client = RefractApiClient(async_get_clientsession(hass), KEY)
    with patch("custom_components.refract.api.asyncio.sleep", sleep):
        for _ in range(30):
            await client.get_library()
    sleep.assert_not_awaited()


async def test_a_list_cut_at_the_page_limit_is_logged_once(hass, aioclient_mock, caplog) -> None:
    n = {"page": 0}

    async def pages(method, url, data):
        n["page"] += 1
        return AiohttpClientMockResponse(method, url, json={"data": [], "next_cursor": f"p{n['page']}", "has_more": True})

    aioclient_mock.get(f"{API}/library", side_effect=pages)
    client = RefractApiClient(async_get_clientsession(hass), KEY)
    await client.get_library()
    await client.get_library()
    assert caplog.text.count("has more than 40 pages") == 1


# ======================================================================== A2, A3: library shapes


@pytest.mark.parametrize("progress", [42, "50%", [1, 2], True])
async def test_a_progress_that_is_not_a_block_does_not_stop_setup(hass, aioclient_mock, entry, progress) -> None:
    odd = {"type": "show", "title": "Odd", "status": "on_hold", "ids": {"refract": "r-odd", "tmdb": 1}, "progress": progress}
    mock_refract(aioclient_mock, **{"/library": page([*LIBRARY, odd])})
    await setup_entry(hass, entry)
    assert entry.state is ConfigEntryState.LOADED


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("2026-11-01T20:00:00+00:00", datetime(2026, 11, 1, 20, tzinfo=dt_util.UTC)),
        ("2026-11-01T20:00:00", "local 2026-11-01 20:00"),
        ("2026-11-01", "local 2026-11-01 00:00"),
        ({"local": "2026-11-01T22:00:00", "tz": "Asia/Nicosia"}, datetime(2026, 11, 1, 20, tzinfo=dt_util.UTC)),
        ({"local": "2026-11-01T22:00:00", "tz": "Not/AZone"}, "local 2026-11-01 22:00"),
        ("nonsense", None),
        ("", None),
        (5, None),
        (None, None),
        ({"tz": "Asia/Nicosia"}, None),
        ({"local": "2026-11-01T22:00:00", "tz": ""}, "local 2026-11-01 22:00"),
        ({"local": "2026-11-01T22:00:00", "tz": "../etc/x"}, "local 2026-11-01 22:00"),
        ({"local": "2026-11-01T22:00:00", "tz": "/etc/localtime"}, "local 2026-11-01 22:00"),
        ({"local": "2026-11-01T22:00:00", "tz": "x" * 5000}, "local 2026-11-01 22:00"),
    ],
)
async def test_last_watched_reads_every_form_of_a_time(hass, value, expected) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    got = _when(value)
    if expected is None:
        assert got is None
    elif isinstance(expected, str):
        local = datetime.fromisoformat(expected.removeprefix("local "))
        assert got == local.replace(tzinfo=dt_util.get_time_zone("Europe/Berlin"))
    else:
        assert got == expected
    assert got is None or got.tzinfo is not None


async def test_the_last_watched_sensor_picks_the_latest_whatever_the_forms(hass, aioclient_mock, entry) -> None:
    def item(title, when, tmdb):
        return {"type": "show", "title": title, "status": "in_progress", "ids": {"refract": f"r-{tmdb}", "tmdb": tmdb}, "progress": {"last_watched_at": when}}

    library = [
        item("Older", "2026-11-01T20:00:00+00:00", 1),
        item("Newest", {"local": "2026-11-03T10:00:00", "tz": "Asia/Nicosia"}, 2),
        item("Date only", "2026-11-02", 3),
        item("Broken", {"weird": 1}, 4),
    ]
    mock_refract(aioclient_mock, **{"/library": page(library)})
    await setup_entry(hass, entry)
    state = hass.states.get("sensor.refract_codex_last_watched")
    assert state.state == "2026-11-03T08:00:00+00:00"
    assert state.attributes["title"] == "Newest"


# ======================================================================== A4, A7: the calendar


def _calendar_with(day: str, title: str) -> dict:
    return {"data": [], "games": [{"game": {"type": "game", "ids": {"refract": "g"}, "title": title}, "release_date": day}]}


async def test_a_month_view_gets_its_last_days_too(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        drop(aioclient_mock, "/calendar")

        async def by_start(method, url, data):
            start = url.query["start"]
            body = _calendar_with("2027-01-02", "Late release") if start == "2026-12-31" else {"data": [], "games": []}
            return AiohttpClientMockResponse(method, url, json=body)

        aioclient_mock.get(f"{API}/calendar", side_effect=by_start)
        seen = len(aioclient_mock.mock_calls)  # the refresh at setup reads windows of its own
        start = dt_util.as_utc(datetime(2026, 11, 30, tzinfo=dt_util.get_default_time_zone()))
        result = await hass.services.async_call(
            "calendar", "get_events",
            {"entity_id": "calendar.refract_codex_upcoming_releases", "start_date_time": start, "end_date_time": start + timedelta(days=35)},
            blocking=True, return_response=True,
        )
    events = result["calendar.refract_codex_upcoming_releases"]["events"]
    assert [e["summary"] for e in events] == ["Late release"], "day 34 of a 35-day view was cut off before"
    starts = sorted(c[1].query["start"] for c in aioclient_mock.mock_calls[seen:] if str(c[1]).startswith(f"{API}/calendar"))
    assert starts == ["2026-11-30", "2026-12-31"]


async def test_the_calendar_answers_from_what_the_integration_has_and_a_short_cache(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        before = gets(aioclient_mock, "/calendar")
        today = dt_util.start_of_local_day()
        for _ in range(5):  # the panel open on this month's first weeks: the refresh already has them
            await hass.services.async_call(
                "calendar", "get_events",
                {"entity_id": "calendar.refract_codex_upcoming_releases", "start_date_time": today, "end_date_time": today + timedelta(days=20)},
                blocking=True, return_response=True,
            )
        assert gets(aioclient_mock, "/calendar") == before
        later = today + timedelta(days=40)
        for _ in range(5):  # an automation asking again and again about a later window: once
            await hass.services.async_call(
                "calendar", "get_events",
                {"entity_id": "calendar.refract_codex_upcoming_releases", "start_date_time": later, "end_date_time": later + timedelta(days=5)},
                blocking=True, return_response=True,
            )
        assert gets(aioclient_mock, "/calendar") == before + 1


async def test_the_calendar_does_not_ask_refract_while_it_is_rate_limiting(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    clock = Clock()
    with freeze_time(TODAY), patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        drop(aioclient_mock, "/me")
        aioclient_mock.get(f"{API}/me", status=429, headers={"Retry-After": "600"}, json={})
        await coordinator.async_refresh()
        assert not coordinator.may_ask_refract()
        before = gets(aioclient_mock, "/calendar")
        later = dt_util.start_of_local_day() + timedelta(days=40)
        # the entity is unavailable now, so ask it directly (as a calendar trigger or a cached panel would)
        calendar = hass.data["entity_components"]["calendar"].get_entity("calendar.refract_codex_upcoming_releases")
        assert await calendar.async_get_events(hass, later, later + timedelta(days=5)) == []
        assert gets(aioclient_mock, "/calendar") == before
        clock.now += 601
        assert coordinator.may_ask_refract()


# ======================================================================== A6: no redirects


async def test_refract_requests_do_not_follow_redirects(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/me", status=302, headers={"Location": "https://elsewhere.example/me"})
    with pytest.raises(RefractRequestError) as err:
        await RefractApiClient(async_get_clientsession(hass), KEY).get_me()
    assert err.value.code == "redirect"
    assert not any("elsewhere" in str(c[1]) for c in aioclient_mock.mock_calls)


async def test_the_redirect_switch_is_off_on_every_request(hass) -> None:
    session = MagicMock()
    response = MagicMock(status=204, headers={})
    session.request.return_value.__aenter__ = AsyncMock(return_value=response)
    session.request.return_value.__aexit__ = AsyncMock(return_value=False)
    client = RefractApiClient(session, KEY)
    await client._request("GET", "/me")
    await client._request("PUT", "/watchlist/r-1")
    assert all(c.kwargs["allow_redirects"] is False for c in session.request.call_args_list)


# ======================================================================== A8, C6: the TMDB cache


async def test_each_account_has_its_own_tmdb_cache_and_takes_over_the_old_shared_one(hass, refract_api, hass_storage) -> None:
    hass_storage["refract_tmdb_profiles"] = {"version": 1, "key": "refract_tmdb_profiles", "data": {}}
    hass_storage["refract_posters"] = {"version": 1, "key": "refract_posters", "data": {"63247": "/old.jpg"}}
    entry = MockConfigEntry(domain=DOMAIN, unique_id="user-1", title="Codex", data={CONF_API_KEY: KEY}, options={CONF_TMDB_API_KEY: TMDB_KEY})
    entry.add_to_hass(hass)
    await setup_entry(hass, entry)
    tmdb = entry.runtime_data.coordinator.tmdb
    assert tmdb._store.key == f"refract_posters_{entry.entry_id}"
    assert tmdb.poster_url(63247) == "https://image.tmdb.org/t/p/w185/old.jpg", "started from the shared file"
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert f"refract_posters_{entry.entry_id}" in hass_storage, "written under the account's own name"


async def test_removing_an_account_removes_its_cache_files(hass, refract_api, hass_storage) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id="user-1", title="Codex", data={CONF_API_KEY: KEY}, options={CONF_TMDB_API_KEY: TMDB_KEY})
    entry.add_to_hass(hass)
    await setup_entry(hass, entry)
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    hass_storage["refract_posters"] = {"version": 1, "key": "refract_posters", "data": {}}
    assert any(k.endswith(entry.entry_id) for k in hass_storage)
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert not any(k.startswith("refract_") for k in hass_storage), sorted(hass_storage)


async def test_the_profile_cache_is_only_written_when_something_changed(hass, refract_api) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id="user-1", title="Codex", data={CONF_API_KEY: KEY}, options={CONF_TMDB_API_KEY: TMDB_KEY})
    entry.add_to_hass(hass)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    tmdb = coordinator.tmdb
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=11))  # the delayed saves run
    await hass.async_block_till_done()
    assert tmdb._dirty == set(), "a delayed save that ran clears its mark, so an unload doesn't write again"
    version = tmdb.profiles_version
    with patch.object(tmdb, "_save_later") as save:
        await coordinator.async_refresh()  # everything is cached: nothing new from TMDB
    assert "profiles" not in [c.args[0] for c in save.call_args_list]
    assert tmdb.profiles_version == version
    await hass.config_entries.async_unload(entry.entry_id)


async def test_profiles_no_longer_asked_for_are_dropped_after_60_days(hass) -> None:
    from custom_components.refract.tmdb import TmdbClient

    tmdb = TmdbClient(hass, MagicMock(), TMDB_KEY, "entry-1")
    old, kept = "2026-01-01", "2026-11-10"
    tmdb._profiles = {
        "movie:1": {"v": 9, "day": old},  # not asked for, old: dropped
        "movie:2": {"v": 9, "day": kept},  # not asked for, recent: kept
        "movie:3": {"v": 9, "day": old},  # asked for: kept
    }
    with patch.object(tmdb, "_save_later") as save:
        tmdb._prune_profiles([("movie", 3)], datetime(2026, 11, 14).date())
        tmdb._prune_profiles([("movie", 3)], datetime(2026, 11, 14).date())  # once a day
    assert sorted(tmdb._profiles) == ["movie:2", "movie:3"]
    save.assert_called_once_with("profiles")


# ======================================================================== A9: the monthly wrap state


async def test_the_wrap_state_is_last_months_count_and_0_when_nothing_was_watched_then(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    with freeze_time("2027-02-10 12:00:00+00:00"):  # last month: January 2027, with no watches
        await setup_entry(hass, entry)
        state = hass.states.get("sensor.refract_codex_monthly_wrap")
    assert state.state == "0"
    assert state.attributes["month"] == "2027-01"


async def test_the_wrap_state_counts_last_month_when_it_had_watches(hass, refract_api, entry) -> None:
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        state = hass.states.get("sensor.refract_codex_monthly_wrap")
    assert state.attributes["month"] == "2026-10" and state.state == "4"


# ======================================================================== A10: one 403 per endpoint


async def test_a_403_on_the_calendar_does_not_hide_the_library(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/calendar", status=403, json={"code": "INSUFFICIENT_SCOPE"})
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    library = gets(aioclient_mock, "/library")
    await coordinator.async_refresh()
    assert gets(aioclient_mock, "/library") == library + 1, "still read on the next refresh"
    assert hass.states.get("sensor.refract_codex_library_total").state == str(len(LIBRARY))
    assert "calendar" in coordinator._denied and "library" not in coordinator._denied


# ======================================================================== A11: the watchlist


async def test_a_watchlist_delete_that_fails_part_way_still_refreshes(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    state = {"n": 0}

    async def second_fails(method, url, data):
        state["n"] += 1
        return AiohttpClientMockResponse(method, url, status=204 if state["n"] == 1 else 500, json=None if state["n"] == 1 else {})

    aioclient_mock.delete(re.compile(rf"{re.escape(API)}/watchlist/.*"), side_effect=second_fails)
    planned = [{"type": "movie", "title": f"P{i}", "status": "planned", "ids": {"refract": f"r-p{i}", "tmdb": 900 + i}} for i in range(2)]
    drop(aioclient_mock, "/library")
    aioclient_mock.get(f"{API}/library", json=page(planned))
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    with patch.object(coordinator, "async_request_refresh", AsyncMock()) as refresh, pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            "todo", "remove_item", {"item": ["P0", "P1"]}, target={"entity_id": "todo.refract_codex_watchlist"}, blocking=True
        )
    refresh.assert_awaited_once()


# ======================================================================== B2: new permissions, a new key


async def test_a_permission_granted_later_reloads_the_integration(hass, aioclient_mock, entry) -> None:
    for path in ("/up-next", "/stats", "/history/episodes", "/history/movies", "/games/sessions"):
        aioclient_mock.get(f"{API}{path}", status=403, json={"code": "INSUFFICIENT_SCOPE"})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        assert hass.states.get("sensor.refract_codex_next_up") is None
        for path in ("/up-next", "/stats", "/history/episodes", "/history/movies", "/games/sessions"):
            drop(aioclient_mock, path)
        mock_refract(aioclient_mock)
        clock.now += 3601  # the hourly look at a refused permission
        with patch.object(hass.config_entries, "async_schedule_reload") as reload:
            await entry.runtime_data.coordinator.async_refresh()
    reload.assert_called_once_with(entry.entry_id)


async def test_no_reload_when_nothing_new_was_granted(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    with patch.object(hass.config_entries, "async_schedule_reload") as reload:
        await entry.runtime_data.coordinator.async_refresh()
    reload.assert_not_called()


async def test_reconfigure_puts_in_a_new_key_for_the_same_account(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    result = await entry.start_reconfigure_flow(hass)
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "reconfigure"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: " rfk_brand_new_key_0000 "})
    assert result["type"] is FlowResultType.ABORT and result["reason"] == "reconfigure_successful"
    assert entry.data[CONF_API_KEY] == "rfk_brand_new_key_0000"


async def test_reconfigure_refuses_a_key_of_another_account(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    drop(aioclient_mock, "/me")
    aioclient_mock.get(f"{API}/me", json={**ME, "id": "someone-else"})
    result = await entry.start_reconfigure_flow(hass)
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: "rfk_other_account_key_00"})
    assert result["type"] is FlowResultType.ABORT and result["reason"] == "wrong_account"
    assert entry.data[CONF_API_KEY] == KEY


async def test_reconfigure_shows_a_rejected_key(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    result = await entry.start_reconfigure_flow(hass)
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {CONF_API_KEY: "not-a-key"})
    assert result["type"] is FlowResultType.FORM and result["errors"] == {"base": "invalid_key_format"}


# ======================================================================== B5, B6: which account, which language


async def test_repairs_name_the_account(hass, aioclient_mock, entry) -> None:
    for path in ("/library", "/calendar", "/up-next", "/stats", "/history/episodes", "/history/movies", "/games/sessions"):
        aioclient_mock.get(f"{API}{path}", status=403, json={})
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    issue = ir.async_get(hass).async_get_issue(DOMAIN, f"missing_permissions_{entry.entry_id}")
    assert issue is not None and issue.translation_placeholders == {"account": "Codex"}


async def test_action_errors_are_translated(hass, aioclient_mock, entry) -> None:
    from homeassistant.exceptions import ServiceValidationError

    mock_refract(aioclient_mock)
    aioclient_mock.put(re.compile(rf"{re.escape(API)}/watchlist/.*"), status=403, json={})
    await setup_entry(hass, entry)
    with pytest.raises(HomeAssistantError) as err:
        await hass.services.async_call(DOMAIN, "add_to_watchlist", {"media_type": "show", "refract_id": "r-1"}, blocking=True)
    assert err.value.translation_key == "missing_permission"
    assert "Settings > Connections > Personal keys" in str(err.value)
    with pytest.raises(ServiceValidationError) as err:
        await hass.services.async_call(DOMAIN, "add_to_watchlist", {"media_type": "show", "refract_id": "r-1", "config_entry_id": "nope"}, blocking=True)
    assert err.value.translation_key == "unknown_account"


# ======================================================================== C1: changes that need no refresh


@pytest.mark.parametrize(
    ("kind", "refresh"),
    [("rating", False), ("game_rating", False), ("library_item", True), ("game_library_item", True), ("something_new", True)],
)
async def test_only_changes_the_integration_uses_start_a_refresh(hass, aioclient_mock, entry, kind, refresh) -> None:
    aioclient_mock.get(f"{API}/changes", json={"data": [{"type": kind, "action": "upsert"}], "next_cursor": "c1", "has_more": False})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        clock.now += 300
        with patch.object(coordinator, "async_request_refresh", AsyncMock()) as asked:
            await coordinator.async_poll_changes()
    assert asked.await_count == (1 if refresh else 0)
    assert coordinator._cursor == "c1", "the cursor moves on either way"


# ======================================================================== C2: the wraps are built once


async def test_the_wraps_are_only_built_again_when_something_they_use_changed(hass, refract_api, entry) -> None:
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        with patch("custom_components.refract.coordinator.build_wraps", wraps=analytics.build_wraps) as build:
            await coordinator.async_refresh()
            await coordinator.async_refresh()
            assert build.call_count == 0, "same history, same day: the last wraps are reused"
            coordinator._history_stale = True
            await coordinator.async_refresh()
            assert build.call_count == 1, "a new history: built again"
    assert hass.states.get("sensor.refract_codex_monthly_wrap").state == "4"


# ======================================================================== C4, C5: card files, recorder


async def test_the_card_folder_is_served_with_caching(hass) -> None:
    from custom_components.refract import frontend

    hass.http = MagicMock()
    hass.http.async_register_static_paths = AsyncMock()
    with patch.object(frontend, "add_extra_js_url") as add:
        await frontend.async_register_card.__wrapped__(hass) if hasattr(frontend.async_register_card, "__wrapped__") else await frontend.async_register_card(hass)
    (config,) = hass.http.async_register_static_paths.await_args.args[0]
    assert config.url_path == "/refract_card" and config.path.endswith("/www") and config.cache_headers is True
    url = add.call_args.args[1]
    assert url.startswith("/refract_card/refract-stats-card.js?v=")


def test_the_card_folder_has_the_card_the_editor_and_the_font() -> None:
    from pathlib import Path

    www = Path(__file__).parents[2] / "custom_components" / "refract" / "www"
    assert sorted(p.name for p in www.iterdir()) == ["flags.woff2", "refract-card-editor.js", "refract-stats-card.js"]


def test_the_wraps_stay_out_of_the_recorder() -> None:
    assert {"months", "years", "pending", "firsts_ready"} <= RefractSensor._unrecorded_attributes
    assert "month" not in RefractSensor._unrecorded_attributes


async def test_after_a_calendar_error_the_calendar_waits_before_asking_again(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    clock = Clock()
    with freeze_time(TODAY), patch("custom_components.refract.calendar.monotonic", clock):
        await setup_entry(hass, entry)
        drop(aioclient_mock, "/calendar")
        aioclient_mock.get(f"{API}/calendar", status=429, headers={"Retry-After": "900"}, json={})
        calendar = hass.data["entity_components"]["calendar"].get_entity("calendar.refract_codex_upcoming_releases")
        later = dt_util.start_of_local_day() + timedelta(days=40)
        before = gets(aioclient_mock, "/calendar")
        for offset in range(5):  # different windows each time: no cache can help
            await calendar.async_get_events(hass, later + timedelta(days=40 * offset), later + timedelta(days=40 * offset + 3))
        assert gets(aioclient_mock, "/calendar") == before + 1, "after the 429, Retry-After is waited out"
        clock.now += 901
        await calendar.async_get_events(hass, later, later + timedelta(days=3))
        assert gets(aioclient_mock, "/calendar") == before + 2


async def test_reconfigure_works_while_another_flow_for_the_account_is_open(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    first = await entry.start_reconfigure_flow(hass)
    second = await entry.start_reconfigure_flow(hass)
    await hass.config_entries.flow.async_configure(first["flow_id"], {CONF_API_KEY: "rfk_first_new_key_00000"})
    result = await hass.config_entries.flow.async_configure(second["flow_id"], {CONF_API_KEY: "rfk_second_new_key_0000"})
    assert result["reason"] == "reconfigure_successful"



# ======================================================================== re-review of 0.14.0


async def test_a_history_that_cannot_be_read_is_waited_for_like_one_that_failed(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    with freeze_time(TODAY) as frozen:
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        reads = gets(aioclient_mock, "/history/episodes")
        with patch.object(coordinator, "_parse_history", side_effect=TypeError("odd shape")):
            coordinator._history_stale = True
            await coordinator.async_refresh()
            coordinator._history_stale = True
            frozen.tick(timedelta(minutes=5))
            await coordinator.async_refresh()
        assert gets(aioclient_mock, "/history/episodes") == reads + 1, "the second refresh waited"
        assert coordinator._history_next_try is not None


async def test_the_wait_also_holds_before_there_is_any_copy(hass, aioclient_mock, entry) -> None:
    aioclient_mock.get(f"{API}/history/episodes", status=429, headers={"Retry-After": "1200"}, json={})
    mock_refract(aioclient_mock)
    with freeze_time(TODAY) as frozen:
        await setup_entry(hass, entry)  # the very first read is refused
        coordinator = entry.runtime_data.coordinator
        assert coordinator._history is None
        tried = gets(aioclient_mock, "/history/episodes")
        frozen.tick(timedelta(minutes=15))
        await coordinator.async_refresh()
        assert gets(aioclient_mock, "/history/episodes") == tried, "Retry-After holds without a copy too"


async def test_profiles_are_not_pruned_from_an_incomplete_list(hass) -> None:
    from custom_components.refract.tmdb import TmdbClient

    tmdb = TmdbClient(hass, MagicMock(), TMDB_KEY, "entry-1")
    tmdb._profiles = {"movie:1": {"v": 9, "day": "2026-01-01"}}
    with patch.object(tmdb, "_may_try", return_value=False):
        await tmdb.async_profiles([], prune=False)
    assert "movie:1" in tmdb._profiles


async def test_the_history_read_failing_does_not_prune(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/history/episodes", status=500, json={})
    mock_refract(aioclient_mock)
    mock_tmdb_any(aioclient_mock)
    entry = MockConfigEntry(domain=DOMAIN, unique_id="user-1", title="Codex", data={CONF_API_KEY: KEY}, options={CONF_TMDB_API_KEY: TMDB_KEY})
    entry.add_to_hass(hass)
    with patch("custom_components.refract.tmdb.TmdbClient._prune_profiles") as prune:
        await setup_entry(hass, entry)
    prune.assert_not_called()
    await hass.config_entries.async_unload(entry.entry_id)


async def test_an_endpoint_refused_at_setup_reloads_when_it_answers_though_its_permission_already_did(hass, aioclient_mock, entry) -> None:
    """/up-next answered at setup but /stats didn't: the stats sensors come with /stats, not the permission."""
    aioclient_mock.get(f"{API}/stats", status=403, json={})
    mock_refract(aioclient_mock)
    clock = Clock()
    with patch("custom_components.refract.coordinator.time.monotonic", clock):
        await setup_entry(hass, entry)
        drop(aioclient_mock, "/stats")
        mock_refract(aioclient_mock)
        clock.now += 3601
        with patch.object(hass.config_entries, "async_schedule_reload") as reload:
            await entry.runtime_data.coordinator.async_refresh()
            await entry.runtime_data.coordinator.async_refresh()
    reload.assert_called_once_with(entry.entry_id)


async def test_a_range_ending_at_midnight_does_not_ask_for_the_next_day(hass, refract_api, entry) -> None:
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        calendar = hass.data["entity_components"]["calendar"].get_entity("calendar.refract_codex_upcoming_releases")
        start = dt_util.start_of_local_day() + timedelta(days=40)
        before = gets(refract_api, "/calendar")
        await calendar.async_get_events(hass, start, start + timedelta(days=31))
    assert gets(refract_api, "/calendar") == before + 1, "exactly 31 days: one window"


async def test_just_after_midnight_yesterdays_copy_is_not_used_for_today(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock, **{"/calendar": {"start": "2026-11-13", "data": [], "games": []}})
    with freeze_time(TODAY):
        await setup_entry(hass, entry)
        calendar = hass.data["entity_components"]["calendar"].get_entity("calendar.refract_codex_upcoming_releases")
        before = gets(aioclient_mock, "/calendar")
        today = dt_util.start_of_local_day()
        await calendar.async_get_events(hass, today, today + timedelta(days=3))
    assert gets(aioclient_mock, "/calendar") == before + 1


def mock_tmdb_any(mock) -> None:
    from .conftest import mock_tmdb

    mock_tmdb(mock)
