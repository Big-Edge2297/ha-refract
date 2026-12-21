"""Calendar of upcoming episodes and game releases."""

from __future__ import annotations

from time import monotonic
from datetime import date, datetime, time, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .api import RefractError, RefractRateLimitError
from .const import LOGGER, SCOPE_LIBRARY
from .coordinator import RefractConfigEntry, RefractCoordinator
from .entity import RefractEntity
from .util import build_events

PARALLEL_UPDATES = 0

# Refract answers at most 31 days at a time. A month view asks for up to 42 days, so a range is read in
# windows of 31 days, at most this many (about four months), each kept for a while: an open calendar
# panel, or an automation asking again and again, must not run into Refract's rate limit.
_WINDOW_DAYS = 31
_MAX_WINDOWS = 4
_CACHE_SECONDS = 15 * 60
_CACHE_SIZE = 16
_ERROR_PAUSE_SECONDS = 120


def _end_as_datetime(event: CalendarEvent) -> datetime:
    if isinstance(event.end, datetime):
        return event.end
    return datetime.combine(event.end, time.min, tzinfo=dt_util.DEFAULT_TIME_ZONE)


async def async_setup_entry(
    hass: HomeAssistant, entry: RefractConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator = entry.runtime_data.coordinator
    if coordinator.data["scopes"].get(SCOPE_LIBRARY):
        async_add_entities([RefractCalendar(coordinator)])


class RefractCalendar(RefractEntity, CalendarEntity):
    """Episodes airing for the shows you track, and the release days of the games you plan to play."""

    _attr_name = "Upcoming releases"
    _attr_icon = "mdi:calendar-star"

    def __init__(self, coordinator: RefractCoordinator) -> None:
        super().__init__(coordinator, "calendar")
        self._cache: dict[date, tuple[float, object]] = {}
        self._paused_until = 0.0

    @property
    def event(self) -> CalendarEvent | None:
        now = dt_util.now()
        for event in build_events(self.coordinator.data.get("calendar")):
            if _end_as_datetime(event) > now:
                return event
        return None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        first: date = dt_util.as_local(start_date).date()
        # the end is exclusive: a range ending at midnight doesn't include that day
        last: date = dt_util.as_local(end_date - timedelta(microseconds=1)).date()
        events: list[CalendarEvent] = []
        window = first
        for _ in range(_MAX_WINDOWS):
            if window > last:
                break
            payload = await self._async_window(window)
            events += build_events(payload) if payload is not None else []
            window += timedelta(days=_WINDOW_DAYS)
        seen: set[tuple] = set()
        unique = []
        for ev in events:
            key = (ev.summary, ev.start, ev.description)
            if key not in seen and ev.start_datetime_local < end_date and _end_as_datetime(ev) > start_date:
                seen.add(key)
                unique.append(ev)
        unique.sort(key=lambda ev: ev.start_datetime_local)
        return unique

    async def _async_window(self, start: date) -> object | None:
        """31 days from `start`: from the integration's own copy when it covers them, else from a short
        cache, else from Refract (not while Refract is rate-limiting or the key is rejected)."""
        today = dt_util.now().date()
        own = self.coordinator.data.get("calendar")
        # the integration's own copy, when it is today's (just after midnight it may still be yesterday's)
        if start == today and isinstance(own, dict) and own.get("start") in (None, today.isoformat()):
            return own
        now = monotonic()
        cached = self._cache.get(start)
        if cached and now - cached[0] < _CACHE_SECONDS:
            self._cache[start] = self._cache.pop(start)  # the least recently used goes first when full
            return cached[1]
        if not self.coordinator.may_ask_refract() or now < self._paused_until:
            return cached[1] if cached else None
        try:
            payload = await self.coordinator.api.get_calendar(start.isoformat(), _WINDOW_DAYS)
        except RefractError as err:
            # a failure keeps the calendar quiet for a while too (Retry-After for a rate limit), so a
            # panel or an automation asking again can't add to the trouble
            wait = min(max(err.retry_after or 60, 60), 3600) if isinstance(err, RefractRateLimitError) else _ERROR_PAUSE_SECONDS
            self._paused_until = now + wait
            LOGGER.warning("Could not fetch Refract calendar: %s", err)
            return cached[1] if cached else None
        self._cache[start] = (now, payload)
        while len(self._cache) > _CACHE_SIZE:
            self._cache.pop(next(iter(self._cache)))
        return payload
