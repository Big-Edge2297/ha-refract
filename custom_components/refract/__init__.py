"""The Refract integration."""

from __future__ import annotations

from datetime import timedelta

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.typing import ConfigType

from .api import RefractApiClient
from .const import CONF_API_KEY, CONF_STEAM_COVERS, CONF_TMDB_API_KEY, DOMAIN, FEED_POLL_SECONDS, LOGGER, missing_permissions_issue_id, tmdb_issue_id
from .coordinator import RefractConfigEntry, RefractCoordinator, RefractData
from .frontend import async_register_card
from .services import async_setup_services
from .steam import SteamCovers
from .steam import async_remove_cache as async_remove_steam_cache
from .tmdb import TmdbClient, async_remove_caches, valid_key

PLATFORMS = [Platform.SENSOR, Platform.CALENDAR, Platform.TODO]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register actions and the dashboard card (once, not per account)."""
    async_setup_services(hass)
    await async_register_card(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: RefractConfigEntry) -> bool:
    session = async_get_clientsession(hass)
    api = RefractApiClient(session, entry.data[CONF_API_KEY])
    tmdb = None
    # A rejected key is reported again, below, if it is still rejected
    ir.async_delete_issue(hass, DOMAIN, tmdb_issue_id(entry.entry_id))
    tmdb_key = entry.options.get(CONF_TMDB_API_KEY)
    if tmdb_key and not valid_key(tmdb_key):
        LOGGER.warning("The TMDB API key in the options is not a valid key, so posters are turned off; enter it again in the options")
    elif tmdb_key:
        tmdb = TmdbClient(hass, session, tmdb_key, entry.entry_id)
        await tmdb.async_load()
        entry.async_on_unload(tmdb.async_flush)
    steam = None
    if entry.options.get(CONF_STEAM_COVERS, True):
        steam = SteamCovers(hass, session, entry.entry_id)
        await steam.async_load()
        entry.async_on_unload(steam.async_flush)
    coordinator = RefractCoordinator(hass, entry, api, tmdb, steam)
    await coordinator.async_config_entry_first_refresh()

    entry.runtime_data = RefractData(api=api, coordinator=coordinator)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    # Refract's changes feed: a cheap look every minute, a refresh only when something changed
    entry.async_on_unload(
        async_track_time_interval(
            hass,
            coordinator.async_poll_changes,
            timedelta(seconds=FEED_POLL_SECONDS),
            name=f"refract changes {entry.entry_id}",
            cancel_on_shutdown=True,
        )
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: RefractConfigEntry) -> bool:
    ir.async_delete_issue(hass, DOMAIN, tmdb_issue_id(entry.entry_id))
    ir.async_delete_issue(hass, DOMAIN, missing_permissions_issue_id(entry.entry_id))
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: RefractConfigEntry) -> None:
    """The account was deleted: its TMDB and Steam cache files go with it (and the old shared ones with the last account)."""
    others = [e for e in hass.config_entries.async_entries(DOMAIN) if e.entry_id != entry.entry_id]
    await async_remove_caches(hass, entry.entry_id, last_entry=not others)
    await async_remove_steam_cache(hass, entry.entry_id)


async def _async_reload(hass: HomeAssistant, entry: RefractConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
