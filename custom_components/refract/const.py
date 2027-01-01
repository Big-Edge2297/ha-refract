"""Constants for the Refract integration."""

from logging import getLogger

DOMAIN = "refract"
LOGGER = getLogger(__package__)

API_BASE = "https://getrefract.app/v1"
USER_AGENT = "ha-refract/0.1.0 (+https://github.com/Big-Edge2297/ha-refract)"
REQUEST_TIMEOUT = 30
RETRY_DELAY_SECONDS = 2  # before the one retry of a read that timed out or lost its connection
# List pages (library, up-next, the history) all share this budget: at most 80 in any 60 seconds, which
# leaves room inside Refract's 120 requests a minute for everything else
PAGE_BUDGET = 80
PAGE_WINDOW_SECONDS = 60
# Pages of 200 (library, 50 for up-next): 40 pages is 8,000 titles, far past a real account. The watch
# history has a row for every play, so it gets more room.
MAX_PAGES = 40
HISTORY_MAX_PAGES = 150
MAX_RESPONSE_BYTES = 8_000_000  # one answer from Refract or TMDB; a page of 200 titles is a few hundred kB
ERROR_BODY_BYTES = 65_536
ETAG_CACHE_SIZE = 32

CONF_API_KEY = "api_key"
CONF_SCAN_INTERVAL = "scan_interval"
CONF_FETCH_HISTORY = "fetch_history"
CONF_TMDB_API_KEY = "tmdb_api_key"
CONF_STEAM_COVERS = "steam_covers"  # covers of upcoming games from the Steam store (on unless turned off)
DEFAULT_SCAN_INTERVAL = 15  # minutes
MIN_SCAN_INTERVAL = 5
MAX_SCAN_INTERVAL = 240

# Permission groups (the app's toggles map onto these scopes)
SCOPE_PROFILE = "profile"
SCOPE_LIBRARY = "library"
SCOPE_HISTORY = "history"

# History (weekly stats) is heavy, so it is refreshed less often than the rest.
HISTORY_REFRESH_MINUTES = 60
# Changes feed: a cheap check every minute; a refresh at most every 2 minutes because of it, and the
# many-page watch history again at most every 10 minutes (a binge would otherwise re-read it each time)
FEED_POLL_SECONDS = 60
FEED_REFRESH_GAP_SECONDS = 120
HISTORY_FEED_MINUTES = 10
FEED_MAX_PAGES = 10
FEED_PAUSE_MINUTES = 30  # after the feed is switched off (503) or keeps failing
# "Upcoming games" looks past the 31 days of the main calendar read: the next two windows are read again
# at most this often (release days rarely move), and after a failure no sooner than the second value
LATER_CALENDAR_MINUTES = 360
LATER_CALENDAR_RETRY_MINUTES = 30

TMDB_KEY_URL = "https://www.themoviedb.org/settings/api"  # where a TMDB API key is created
TMDB_API_BASE = "https://api.themoviedb.org/3"
ISSUE_TMDB_KEY = "tmdb_key_rejected"
ISSUE_MISSING_PERMISSIONS = "missing_permissions"
# A permission the key was refused (403) is asked for again after this long
SCOPE_RECHECK_MINUTES = 60
MAX_STATS_FIELDS = 80


def tmdb_issue_id(entry_id: str) -> str:
    """Repair issue id of an account whose TMDB key was rejected."""
    return f"{ISSUE_TMDB_KEY}_{entry_id}"


def missing_permissions_issue_id(entry_id: str) -> str:
    """Repair issue id of an account whose key can read nothing useful."""
    return f"{ISSUE_MISSING_PERMISSIONS}_{entry_id}"


TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w185"  # posters and profile photos
TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/w780"  # wide pictures of upcoming movies and shows
