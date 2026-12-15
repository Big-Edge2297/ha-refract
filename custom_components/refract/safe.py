"""Checks for ids, text and image paths that come from outside the integration.

Everything here is pure (no Home Assistant import), so it can be tested on its own.
"""

from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlsplit


# A Refract id: letters, digits, "_" and "-" (no dots, slashes or anything a URL path could treat specially).
# Refract's own rule for ids.refract (its OpenAPI pattern ^[A-Za-z0-9_-]+$, at most 64 characters).
# No dots or slashes, so an id can never walk out of its place in a URL path.
REFRACT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}\Z")
IMDB_ID_RE = re.compile(r"^tt\d{1,10}\Z")
# A library status such as in_progress or on_hold; new statuses Refract adds later still pass.
STATUS_RE = re.compile(r"^[a-z][a-z_]{1,31}\Z")
# Highest id any of the services uses (TMDB and TVDB ids are far below this)
MAX_NUMERIC_ID = 10**10

IMAGE_HOST = "image.tmdb.org"
# /t/p/<size>/<file>.jpg
IMAGE_URL_PATH_RE = re.compile(r"/t/p/[A-Za-z0-9_]{1,16}/[A-Za-z0-9_-]{1,64}\.(?:jpg|jpeg|png|webp)\Z")
KEY_MAX_LENGTH = 512
TEXT_LIMIT = 200

_CONTROL_RE = re.compile(r"[\x00-\x1f\x7f-\x9f  ]+")


def valid_refract_id(value: Any) -> bool:
    return isinstance(value, str) and REFRACT_ID_RE.match(value) is not None


def valid_imdb_id(value: Any) -> bool:
    return isinstance(value, str) and IMDB_ID_RE.match(value) is not None


def valid_numeric_id(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and 0 < value < MAX_NUMERIC_ID


def clean_text(value: Any, limit: int = TEXT_LIMIT) -> str:
    """Text for a log line or an error: one line, control characters replaced, cut to `limit`."""
    text = _CONTROL_RE.sub(" ", str(value)).strip()
    return text if len(text) <= limit else text[: limit - 1] + "…"


def is_tmdb_image_url(value: Any) -> bool:
    """Whether `value` is an https URL on image.tmdb.org, with no credentials or port."""
    if not isinstance(value, str) or len(value) > 300 or _CONTROL_RE.search(value) or " " in value:
        return False
    try:
        parts = urlsplit(value)
        port = parts.port
    except ValueError:
        return False
    return (
        parts.scheme == "https"
        and parts.hostname == IMAGE_HOST
        and port is None
        and parts.username is None
        and IMAGE_URL_PATH_RE.match(parts.path) is not None
        and not parts.query
        and not parts.fragment
    )
