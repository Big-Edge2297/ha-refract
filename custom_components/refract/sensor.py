"""Refract sensors."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.util import dt as dt_util

from .analytics import count_waiting, first_waiting, public_up_next
from .const import MAX_STATS_FIELDS, SCOPE_HISTORY, SCOPE_LIBRARY, SCOPE_PROFILE
from .coordinator import RefractConfigEntry, RefractCoordinator
from .entity import RefractEntity
from .util import flatten_numbers, item_title

PARALLEL_UPDATES = 0


def _count(status: str | None = None, *, kind: str | None = None, anime: bool | None = None):
    def fn(data: dict[str, Any]) -> int:
        items = data["library"]
        if status:
            items = [i for i in items if i.get("status") == status]
        if kind:
            items = [i for i in items if i.get("type") == kind]
        if anime is not None:
            items = [i for i in items if bool(i.get("is_anime")) is anime]
        return len(items)

    return fn


def _when(value: Any) -> datetime | None:
    """A watch time as an aware datetime, whatever form Refract gives it in.

    An ISO string with an offset is used as it is; one without (or a plain date) is read in Home
    Assistant's time zone; a `{"local", "tz"}` block in its own zone. Anything else is no time at all.
    """
    tz = dt_util.get_default_time_zone()
    if isinstance(value, dict):
        try:
            zone = dt_util.get_time_zone(value["tz"]) if isinstance(value.get("tz"), str) else None
        except (ValueError, OSError):  # "", "../x", a path or a very long name: not a zone at all
            zone = None
        tz, value = zone or tz, value.get("local")
    if not isinstance(value, str) or not value:
        return None
    try:
        when = dt_util.parse_datetime(value)
        if when is None:
            day = dt_util.parse_date(value)
            when = datetime(day.year, day.month, day.day) if day else None
    except (TypeError, ValueError):
        return None
    if when is None:
        return None
    return when if when.tzinfo else when.replace(tzinfo=tz)


def _last_watched(data: dict[str, Any]) -> tuple[dict[str, Any], datetime] | None:
    best: tuple[dict[str, Any], datetime] | None = None
    for item in data["library"]:
        progress = item.get("progress")
        when = _when(progress.get("last_watched_at")) if isinstance(progress, dict) else None
        if when is not None and (best is None or when > best[1]):
            best = (item, when)
    return best


def _last_watched_value(data: dict[str, Any]) -> datetime | None:
    found = _last_watched(data)
    return found[1] if found else None


def _last_watched_attrs(data: dict[str, Any]) -> dict[str, Any]:
    found = _last_watched(data)
    if not found:
        return {}
    item = found[0]
    last = item["progress"].get("last_watched")
    last = last if isinstance(last, dict) else {}
    return {
        "title": item.get("title"),
        "season": last.get("season"),
        "episode": last.get("number"),
        "tmdb_id": (item.get("ids") or {}).get("tmdb"),
        "is_anime": item.get("is_anime"),
    }


def _by_status(data: dict[str, Any]) -> dict[str, Any]:
    counts: dict[str, int] = {}
    for item in data["library"]:
        counts[item.get("status", "unknown")] = counts.get(item.get("status", "unknown"), 0) + 1
    return {"by_status": counts}


def _up_next_attrs(data: dict[str, Any]) -> dict[str, Any]:
    return {"items": [public_up_next(i) for i in data["up_next"][:10]]}


def _next_up_value(data: dict[str, Any]) -> str | None:
    first = first_waiting(data["up_next"])
    return item_title(first) if first else None


def _next_up_attrs(data: dict[str, Any]) -> dict[str, Any]:
    waiting = first_waiting(data["up_next"])
    if not waiting:
        return {}
    first = public_up_next(waiting)
    tmdb = ((first.get("show") or {}).get("ids") or {}).get("tmdb")
    poster = data["posters"].get(tmdb) if tmdb is not None else None
    if poster:
        first["poster_url"] = poster
    return first


def _analytics(data: dict[str, Any]) -> dict[str, Any] | None:
    return data.get("analytics")


def _last_7_value(data: dict[str, Any]) -> int | None:
    info = _analytics(data)
    return info["episodes"] + info["movies"] if info else None


def _last_7_attrs(data: dict[str, Any]) -> dict[str, Any]:
    info = _analytics(data)
    if not info:
        return {}
    return {
        "days": info["days"],
        "episodes": info["episodes"],
        "movies": info["movies"],
        "busiest_day": info["busiest"],
    }


def _average_value(data: dict[str, Any]) -> float | None:
    info = _analytics(data)
    return info["average"]["hours_per_week"] if info else None


def _average_attrs(data: dict[str, Any]) -> dict[str, Any]:
    info = _analytics(data)
    return dict(info["average"]) if info else {}


def _last_month() -> str:
    """The month before this one, as YYYY-MM, in Home Assistant's time zone."""
    first = dt_util.now().date().replace(day=1)
    return (first - timedelta(days=1)).strftime("%Y-%m")


def _wrap_value(data: dict[str, Any]) -> int | None:
    # The state is last month's items (0 when nothing was watched then; the wraps leave out empty
    # months, so the newest finished one in the list can be older). The running month is the first of
    # the `months` attribute.
    if not data.get("wraps"):
        return None
    wanted = _last_month()
    month = next((m for m in data["wraps"].get("months") or [] if m.get("month") == wanted), None)
    return month["items"] if month else 0


def _wrap_attrs(data: dict[str, Any]) -> dict[str, Any]:
    wraps = data.get("wraps") or {}
    return {
        "month": _last_month(),
        "months": wraps.get("months") or [],
        "years": wraps.get("years") or [],
        "pending": wraps.get("pending", 0),
        "firsts_ready": wraps.get("firsts_ready", False),
    }


def _top_picks_attrs(data: dict[str, Any]) -> dict[str, Any]:
    info = data.get("top_picks")
    return {k: v for k, v in info.items() if k != "titles"} if info else {}


@dataclass(frozen=True, kw_only=True)
class RefractSensorDescription(SensorEntityDescription):
    """Describes a Refract sensor."""

    scope: str
    value_fn: Callable[[dict[str, Any]], Any]
    attrs_fn: Callable[[dict[str, Any]], dict[str, Any]] | None = None
    needs_history: bool = False
    needs_tmdb: bool = False


def _library_sensor(key: str, name: str, icon: str, fn, attrs=None) -> RefractSensorDescription:
    return RefractSensorDescription(
        key=key,
        name=name,
        icon=icon,
        scope=SCOPE_LIBRARY,
        native_unit_of_measurement="titles",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=fn,
        attrs_fn=attrs,
    )


SENSORS: tuple[RefractSensorDescription, ...] = (
    _library_sensor("library_total", "Library total", "mdi:bookshelf", lambda d: len(d["library"]), _by_status),
    _library_sensor("in_progress", "In progress", "mdi:play-circle-outline", _count("in_progress")),
    _library_sensor("planned", "Watchlist", "mdi:bookmark-outline", _count("planned")),
    _library_sensor("up_to_date", "Up to date", "mdi:check-circle-outline", _count("up_to_date")),
    _library_sensor("completed", "Completed", "mdi:check-all", _count("completed")),
    _library_sensor("movies", "Movies", "mdi:movie-outline", _count(kind="movie")),
    _library_sensor("shows", "TV shows", "mdi:television-classic", _count(kind="show", anime=False)),
    _library_sensor("anime", "Anime", "mdi:star-four-points-outline", _count(anime=True)),
    RefractSensorDescription(
        key="last_watched",
        name="Last watched",
        icon="mdi:history",
        device_class=SensorDeviceClass.TIMESTAMP,
        scope=SCOPE_LIBRARY,
        value_fn=_last_watched_value,
        attrs_fn=_last_watched_attrs,
    ),
    RefractSensorDescription(
        key="up_next_count",
        name="Shows waiting",
        icon="mdi:playlist-play",
        scope=SCOPE_HISTORY,
        native_unit_of_measurement="shows",
        value_fn=lambda d: count_waiting(d["up_next"]),
        attrs_fn=_up_next_attrs,
    ),
    RefractSensorDescription(
        key="next_up",
        name="Next up",
        icon="mdi:television-play",
        scope=SCOPE_HISTORY,
        value_fn=_next_up_value,
        attrs_fn=_next_up_attrs,
    ),
    RefractSensorDescription(
        key="catch_up",
        name="Catch up",
        icon="mdi:playlist-check",
        scope=SCOPE_HISTORY,
        native_unit_of_measurement="episodes",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: d["backlog"]["total"],
        attrs_fn=lambda d: {k: v for k, v in d["backlog"].items() if k != "total"},
    ),
    RefractSensorDescription(
        key="still_to_finish",
        name="Still to finish",
        icon="mdi:timer-sand",
        device_class=SensorDeviceClass.DURATION,
        native_unit_of_measurement="min",
        state_class=SensorStateClass.MEASUREMENT,
        scope=SCOPE_LIBRARY,
        value_fn=lambda d: d["finish"]["minutes"],
        attrs_fn=lambda d: {k: v for k, v in d["finish"].items() if k != "minutes"},
    ),
    RefractSensorDescription(
        key="last_7_days",
        name="Last 7 days",
        icon="mdi:chart-bar",
        scope=SCOPE_HISTORY,
        native_unit_of_measurement="views",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=_last_7_value,
        attrs_fn=_last_7_attrs,
        needs_history=True,
    ),
    RefractSensorDescription(
        key="average_per_week",
        name="Average per week",
        icon="mdi:calendar-week",
        scope=SCOPE_HISTORY,
        device_class=SensorDeviceClass.DURATION,
        native_unit_of_measurement="h",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=_average_value,
        attrs_fn=_average_attrs,
        needs_history=True,
    ),
    RefractSensorDescription(
        key="airing_this_week",
        name="Airing this week",
        icon="mdi:calendar-star",
        scope=SCOPE_LIBRARY,
        native_unit_of_measurement="episodes",
        value_fn=lambda d: len(d["airing"]),
        attrs_fn=lambda d: {"episodes": d["airing"]},
    ),
    RefractSensorDescription(
        key="upcoming_episodes",
        name="Upcoming episodes",
        icon="mdi:television-classic",
        scope=SCOPE_LIBRARY,
        native_unit_of_measurement="episodes",
        value_fn=lambda d: sum(e["count"] for e in d.get("upcoming_episodes") or []),
        attrs_fn=lambda d: {"episodes": d.get("upcoming_episodes") or [], "new_seasons": d.get("new_seasons") or []},
    ),
    RefractSensorDescription(
        key="upcoming_movies",
        name="Upcoming movies",
        icon="mdi:movie-open-star",
        scope=SCOPE_LIBRARY,
        native_unit_of_measurement="movies",
        value_fn=lambda d: len(d.get("upcoming_movies") or []),
        attrs_fn=lambda d: {"movies": d.get("upcoming_movies") or [], "out_now": d.get("out_now_movies") or []},
        needs_tmdb=True,
    ),
    RefractSensorDescription(
        key="upcoming_games",
        name="Upcoming games",
        icon="mdi:gamepad-variant",
        scope=SCOPE_LIBRARY,
        native_unit_of_measurement="games",
        value_fn=lambda d: len(d.get("upcoming_games") or []),
        attrs_fn=lambda d: {"games": d.get("upcoming_games") or []},
    ),
    RefractSensorDescription(
        key="monthly_wrap",
        name="Monthly wrap",
        icon="mdi:calendar-star",
        scope=SCOPE_HISTORY,
        native_unit_of_measurement="items",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=_wrap_value,
        attrs_fn=_wrap_attrs,
        needs_history=True,
    ),
    RefractSensorDescription(
        key="top_picks",
        name="Top picks",  # the entity id comes from the name: sensor.*_top_picks
        icon="mdi:podium-gold",
        scope=SCOPE_LIBRARY,
        native_unit_of_measurement="titles",
        state_class=SensorStateClass.MEASUREMENT,
        value_fn=lambda d: (d.get("top_picks") or {}).get("titles"),
        attrs_fn=_top_picks_attrs,
        needs_tmdb=True,
    ),
    RefractSensorDescription(
        key="username",
        name="Username",
        icon="mdi:account",
        entity_category=EntityCategory.DIAGNOSTIC,
        scope=SCOPE_PROFILE,
        value_fn=lambda d: (d["me"] or {}).get("username"),
        attrs_fn=lambda d: {
            k: (d["me"] or {}).get(k) for k in ("display_name", "country", "timezone", "profile_url")
        },
    ),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: RefractConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator = entry.runtime_data.coordinator
    scopes = coordinator.data["scopes"]

    history_on = coordinator.data["history_enabled"]
    entities: list[SensorEntity] = [
        RefractSensor(coordinator, desc)
        for desc in SENSORS
        if scopes.get(desc.scope)
        and (history_on or not desc.needs_history)
        and (coordinator.tmdb is not None or not desc.needs_tmdb)
    ]
    # Stats: one sensor per numeric field, so new fields appear automatically.
    if scopes.get(SCOPE_HISTORY):
        entities += [
            RefractStatsSensor(coordinator, key)
            for key, _ in list(flatten_numbers(coordinator.data["stats"]))[:MAX_STATS_FIELDS]
        ]
    async_add_entities(entities)


class RefractSensor(RefractEntity, SensorEntity):
    """Sensor driven by a description."""

    entity_description: RefractSensorDescription
    _unrecorded_attributes = frozenset(
        {
            "items", "days", "shows", "episodes", "movies", "out_now", "new_seasons", "games", "actor", "director", "writer", "decade", "genre", "country",
            # the wraps: large, and rebuilt after every watch; the state and `month` are enough for history
            "months", "years", "pending", "firsts_ready",
        }
    )

    def __init__(self, coordinator: RefractCoordinator, description: RefractSensorDescription) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> Any:
        return self.entity_description.value_fn(self.coordinator.data)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        fn = self.entity_description.attrs_fn
        return fn(self.coordinator.data) if fn else None


class RefractStatsSensor(RefractEntity, SensorEntity):
    """A numeric field from /v1/stats."""

    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_icon = "mdi:chart-box-outline"

    def __init__(self, coordinator: RefractCoordinator, field: str) -> None:
        super().__init__(coordinator, f"stats_{field}")
        self._field = field
        self._attr_name = f"Stats {field.replace('_', ' ')}"
        lowered = field.lower()
        if "minute" in lowered:
            self._attr_native_unit_of_measurement = "min"
        elif "hour" in lowered:
            self._attr_native_unit_of_measurement = "h"
        elif "second" in lowered:
            self._attr_native_unit_of_measurement = "s"

    @property
    def native_value(self) -> float | None:
        return dict(flatten_numbers(self.coordinator.data["stats"])).get(self._field)
