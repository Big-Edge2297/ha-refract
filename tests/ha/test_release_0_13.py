"""0.13.0: one retry of a slow read, recovery within a minute, the history after watch actions."""

from __future__ import annotations

import asyncio
import re
from unittest.mock import patch

import aiohttp
import pytest
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse

from homeassistant.helpers.aiohttp_client import async_get_clientsession

from custom_components.refract.api import RefractApiClient, RefractConnectionError, RefractRequestError

from .conftest import mock_refract, setup_entry
from .refract_data import API, ME

KEY = "rfk_" + "t" * 40


@pytest.fixture(autouse=True)
def no_wait():
    with patch("custom_components.refract.api.RETRY_DELAY_SECONDS", 0):
        yield


def count(mock, method: str, path: str) -> int:
    return sum(1 for c in mock.mock_calls if c[0] == method and str(c[1]).split("?")[0] == f"{API}{path}")


def flaky(failures: int, body, exc: Exception | None = None):
    """A route that fails `failures` times (a timeout unless `exc`), then answers `body`."""
    state = {"left": failures}

    async def answer(method, url, data):
        if state["left"]:
            state["left"] -= 1
            raise exc or asyncio.TimeoutError()
        return AiohttpClientMockResponse(method, url, json=body)

    return answer


async def test_a_read_that_times_out_once_is_tried_again_and_works(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/me", side_effect=flaky(1, ME))
    client = RefractApiClient(async_get_clientsession(hass), KEY)
    assert (await client.get_me())["id"] == ME["id"]
    assert count(aioclient_mock, "GET", "/me") == 2


@pytest.mark.parametrize("exc", [aiohttp.ServerDisconnectedError(), aiohttp.ClientConnectionError(), aiohttp.ClientPayloadError()])
async def test_a_lost_connection_on_a_read_is_tried_again(hass, aioclient_mock, exc) -> None:
    aioclient_mock.get(f"{API}/me", side_effect=flaky(1, ME, exc))
    assert (await RefractApiClient(async_get_clientsession(hass), KEY).get_me())["id"] == ME["id"]


async def test_a_read_is_tried_twice_at_most(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/me", side_effect=flaky(5, ME))
    with pytest.raises(RefractConnectionError, match=r"Cannot reach Refract \(TimeoutError\)") as err:
        await RefractApiClient(async_get_clientsession(hass), KEY).get_me()
    assert count(aioclient_mock, "GET", "/me") == 2
    assert err.value.__cause__ is None and err.value.__context__ is None


async def test_a_write_is_never_repeated(hass, aioclient_mock) -> None:
    aioclient_mock.put(re.compile(rf"{re.escape(API)}/history/.*"), side_effect=flaky(1, {}))
    client = RefractApiClient(async_get_clientsession(hass), KEY)
    with pytest.raises(RefractConnectionError):
        await client.set_episode_watched("r-1", 1, 1)
    assert sum(1 for c in aioclient_mock.mock_calls if c[0] == "PUT") == 1


async def test_an_error_answer_is_not_retried(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/me", status=500, json={"code": "INTERNAL"})
    with pytest.raises(Exception):
        await RefractApiClient(async_get_clientsession(hass), KEY).get_me()
    assert count(aioclient_mock, "GET", "/me") == 1


async def test_a_bad_body_is_not_retried(hass, aioclient_mock) -> None:
    aioclient_mock.get(f"{API}/me", text="{not json")
    with pytest.raises(RefractRequestError):
        await RefractApiClient(async_get_clientsession(hass), KEY).get_me()
    assert count(aioclient_mock, "GET", "/me") == 1


async def test_the_retry_waits_two_seconds_first_with_no_trace_of_the_error(hass, aioclient_mock) -> None:
    from custom_components.refract.const import RETRY_DELAY_SECONDS

    assert RETRY_DELAY_SECONDS == 2
    aioclient_mock.get(f"{API}/me", side_effect=flaky(1, ME))
    seen = {}

    async def sleep(seconds):
        import sys

        seen["seconds"], seen["handling"] = seconds, sys.exc_info()[1]

    with patch("custom_components.refract.api.RETRY_DELAY_SECONDS", 2), patch("custom_components.refract.api.asyncio.sleep", sleep):
        await RefractApiClient(async_get_clientsession(hass), KEY).get_me()
    assert seen == {"seconds": 2, "handling": None}, "the wait runs outside the except block"


# -------------------------------------------------------------- recovery


async def fail_then_recover(hass, aioclient_mock, entry):
    """Set up, then make the next refresh fail with a timeout; returns the coordinator, unavailable."""
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me")]
    aioclient_mock.get(f"{API}/me", exc=asyncio.TimeoutError())
    await coordinator.async_refresh()
    assert coordinator.last_update_success is False
    assert hass.states.get("sensor.refract_codex_library_total").state == "unavailable"
    return coordinator


async def test_after_a_failed_update_the_minute_check_refreshes_as_soon_as_refract_answers(hass, aioclient_mock, entry) -> None:
    from datetime import timedelta

    from pytest_homeassistant_custom_component.common import async_fire_time_changed

    from homeassistant.util import dt as dt_util

    coordinator = await fail_then_recover(hass, aioclient_mock, entry)
    await coordinator.async_poll_changes()  # still down: nothing happens
    assert coordinator.last_update_success is False
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me")]
    aioclient_mock.get(f"{API}/me", json=ME)
    await coordinator.async_poll_changes()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=11))
    await hass.async_block_till_done()
    assert coordinator.last_update_success is True
    assert hass.states.get("sensor.refract_codex_library_total").state != "unavailable"


async def test_while_down_the_check_does_not_read_the_changes_feed(hass, aioclient_mock, entry) -> None:
    coordinator = await fail_then_recover(hass, aioclient_mock, entry)
    before = count(aioclient_mock, "GET", "/changes")
    await coordinator.async_poll_changes()
    assert count(aioclient_mock, "GET", "/changes") == before


async def test_a_rejected_key_is_left_to_reauthentication(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me") and "/changes/head" not in str(m._url)]
    aioclient_mock.get(f"{API}/me", status=401, json={"code": "UNAUTHORIZED"})
    await coordinator.async_refresh()
    assert coordinator.last_update_success is False
    before = count(aioclient_mock, "GET", "/me")
    await coordinator.async_poll_changes()
    assert count(aioclient_mock, "GET", "/me") == before, "no probing with a key Refract rejected"


async def test_a_rate_limit_pauses_the_check(hass, aioclient_mock, entry) -> None:
    clock = {"now": 10_000.0}
    with patch("custom_components.refract.coordinator.time.monotonic", lambda: clock["now"]):
        coordinator = await fail_then_recover(hass, aioclient_mock, entry)
        aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me")]
        aioclient_mock.get(f"{API}/me", status=429, headers={"Retry-After": "600"}, json={"code": "RATE_LIMITED"})
        await coordinator.async_poll_changes()
        asked = count(aioclient_mock, "GET", "/me")
        clock["now"] += 300
        await coordinator.async_poll_changes()
        assert count(aioclient_mock, "GET", "/me") == asked, "waits out Retry-After"
        clock["now"] += 301
        await coordinator.async_poll_changes()
        assert count(aioclient_mock, "GET", "/me") == asked + 1


async def test_a_rate_limited_refresh_makes_the_check_wait_out_retry_after(hass, aioclient_mock, entry) -> None:
    clock = {"now": 10_000.0}
    with patch("custom_components.refract.coordinator.time.monotonic", lambda: clock["now"]):
        mock_refract(aioclient_mock)
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me")]
        aioclient_mock.get(f"{API}/me", status=429, headers={"Retry-After": "600"}, json={"code": "RATE_LIMITED"})
        await coordinator.async_refresh()
        assert coordinator.last_update_success is False
        asked = count(aioclient_mock, "GET", "/me")
        for _ in range(9):
            clock["now"] += 60
            await coordinator.async_poll_changes()
        assert count(aioclient_mock, "GET", "/me") == asked, "nothing before Retry-After, even on HA without retry_after"
        clock["now"] += 61
        await coordinator.async_poll_changes()
        assert count(aioclient_mock, "GET", "/me") == asked + 1


async def test_an_error_answer_is_not_checked_every_minute(hass, aioclient_mock, entry) -> None:
    mock_refract(aioclient_mock)
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/stats")]
    aioclient_mock.get(f"{API}/stats", status=500, json={"code": "INTERNAL"})
    await coordinator.async_refresh()
    assert coordinator.last_update_success is False
    asked = count(aioclient_mock, "GET", "/me")
    for _ in range(5):
        await coordinator.async_poll_changes()
    assert count(aioclient_mock, "GET", "/me") == asked, "a 500 would fail again: wait for the update interval"


async def test_a_key_without_the_profile_permission_still_recovers(hass, aioclient_mock, entry) -> None:
    coordinator = await fail_then_recover(hass, aioclient_mock, entry)
    aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me")]
    aioclient_mock.get(f"{API}/me", status=403, json={"code": "INSUFFICIENT_SCOPE"})
    with patch.object(coordinator, "async_request_refresh") as refresh:
        await coordinator.async_poll_changes()
    refresh.assert_awaited_once()


async def test_no_check_while_a_refresh_is_running(hass, aioclient_mock, entry) -> None:
    coordinator = await fail_then_recover(hass, aioclient_mock, entry)
    coordinator._refreshing = True
    asked = count(aioclient_mock, "GET", "/me")
    await coordinator.async_poll_changes()
    assert count(aioclient_mock, "GET", "/me") == asked


async def test_the_check_backs_off_when_its_refresh_fails_again(hass, aioclient_mock, entry) -> None:
    clock = {"now": 10_000.0}
    with patch("custom_components.refract.coordinator.time.monotonic", lambda: clock["now"]):
        coordinator = await fail_then_recover(hass, aioclient_mock, entry)
        # /me answers again, but the library still times out: each refresh the check starts fails
        aioclient_mock._mocks[:] = [m for m in aioclient_mock._mocks if not str(m._url).endswith("/me") and "/library" not in str(m._url)]
        aioclient_mock.get(f"{API}/me", json=ME)
        aioclient_mock.get(re.compile(rf"{re.escape(API)}/library.*"), exc=asyncio.TimeoutError())
        started = []
        real = coordinator.async_request_refresh

        async def refresh():
            started.append(clock["now"])
            await coordinator.async_refresh()

        with patch.object(coordinator, "async_request_refresh", refresh):
            for _ in range(20):
                await coordinator.async_poll_changes()
                clock["now"] += 60
        gaps = [b - a for a, b in zip(started, started[1:])]
        assert gaps[:3] == [120, 240, 480] and all(g <= 900 for g in gaps), gaps
        assert real


async def test_a_watch_marked_in_home_assistant_reaches_the_history_within_10_minutes_by_itself(hass, refract_api, entry) -> None:
    from datetime import timedelta

    clock = {"now": 10_000.0}
    with patch("custom_components.refract.coordinator.time.monotonic", lambda: clock["now"]):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        coordinator.invalidate_history()
        read = count(refract_api, "GET", "/history/episodes")
        clock["now"] += 200
        await coordinator.async_poll_changes()
        assert count(refract_api, "GET", "/history/episodes") == read, "too soon"
        coordinator._history["at"] -= timedelta(minutes=10)  # the copy is now 10 minutes old
        with patch.object(coordinator, "async_request_refresh", coordinator.async_refresh):
            await coordinator.async_poll_changes()
        assert count(refract_api, "GET", "/history/episodes") == read + 1, "no change in the feed, no update interval: the poll did it"
        assert coordinator._history_feed_stale is False


async def test_the_same_happens_when_the_feed_is_paused(hass, aioclient_mock, entry) -> None:
    from datetime import timedelta

    aioclient_mock.get(f"{API}/changes/head", status=503, json={"code": "FEED_OFF"})
    mock_refract(aioclient_mock)
    clock = {"now": 10_000.0}
    with patch("custom_components.refract.coordinator.time.monotonic", lambda: clock["now"]):
        await setup_entry(hass, entry)
        coordinator = entry.runtime_data.coordinator
        assert coordinator.feed_status["paused"] is True
        coordinator.invalidate_history()
        coordinator._history["at"] -= timedelta(minutes=10)
        clock["now"] += 200
        read = count(aioclient_mock, "GET", "/history/episodes")
        with patch.object(coordinator, "async_request_refresh", coordinator.async_refresh):
            await coordinator.async_poll_changes()
        assert count(aioclient_mock, "GET", "/history/episodes") == read + 1


async def test_a_watch_written_while_the_history_is_read_stays_waiting(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    real = coordinator.api.get_movie_history

    async def mid_read():
        coordinator.invalidate_history()  # a service call lands between the pages
        return await real()

    coordinator._history_stale = True
    with patch.object(coordinator.api, "get_movie_history", mid_read):
        await coordinator.async_refresh()
    assert coordinator._history_feed_stale is True, "that watch may not be in the pages read"


async def test_a_slow_look_is_not_overlapped_by_the_next(hass, refract_api, entry) -> None:
    await setup_entry(hass, entry)
    coordinator = entry.runtime_data.coordinator
    coordinator._polling = True
    before = count(refract_api, "GET", "/changes")
    await coordinator.async_poll_changes()
    assert count(refract_api, "GET", "/changes") == before
