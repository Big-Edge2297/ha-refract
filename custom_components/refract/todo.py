"""Watchlist as a to-do list."""

from __future__ import annotations

from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .api import RefractError, RefractScopeError
from .const import SCOPE_LIBRARY
from .coordinator import RefractConfigEntry, RefractCoordinator
from .entity import RefractEntity
from .safe import clean_text, valid_refract_id

PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: RefractConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator = entry.runtime_data.coordinator
    if coordinator.data["scopes"].get(SCOPE_LIBRARY):
        async_add_entities([RefractWatchlist(coordinator)])


class RefractWatchlist(RefractEntity, TodoListEntity):
    """Titles with status 'planned'. Items can be removed from Home Assistant.

    Adding is done with the refract.add_to_watchlist action, because the API
    adds titles by id rather than by free-text name.
    """

    _attr_name = "Watchlist"
    _attr_icon = "mdi:bookmark-multiple-outline"
    _attr_supported_features = TodoListEntityFeature.DELETE_TODO_ITEM

    def __init__(self, coordinator: RefractCoordinator) -> None:
        super().__init__(coordinator, "watchlist")

    @property
    def todo_items(self) -> list[TodoItem]:
        items = []
        for entry in self.coordinator.data["watchlist"]:
            ref = (entry.get("ids") or {}).get("refract")
            if not valid_refract_id(ref):
                continue
            year = entry.get("year")
            year_text = f" ({year})" if isinstance(year, int) and not isinstance(year, bool) and year else ""
            kind = entry.get("type") if entry.get("type") in ("movie", "show") else ""
            items.append(
                TodoItem(
                    uid=ref,
                    summary=f"{clean_text(entry.get('title') or 'Untitled', 120)}{year_text}",
                    status=TodoItemStatus.NEEDS_ACTION,
                    description=("Anime " if entry.get("is_anime") else "") + kind,
                )
            )
        return sorted(items, key=lambda i: (i.summary or "").lower())

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        # only titles of this watchlist can be removed
        own = {item.uid for item in self.todo_items}
        if unknown := [uid for uid in uids if uid not in own]:
            raise HomeAssistantError(f"{len(unknown)} of the items are not on this watchlist")
        try:
            for uid in uids:
                await self.coordinator.api.remove_from_watchlist(uid)
        except RefractScopeError as err:
            raise HomeAssistantError(
                "Your Refract key needs the 'Add, remove and move titles in your library' permission."
            ) from err
        except RefractError as err:
            raise HomeAssistantError(f"Refract: {err}") from err
        await self.coordinator.async_request_refresh()
