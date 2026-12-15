"""Tests for the pure checks in safe.py and the shape checks added to analytics.py (0.11.0)."""

import importlib.util
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1] / "custom_components" / "refract"


def load(name: str):
    spec = importlib.util.spec_from_file_location(f"refract_{name}", ROOT / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


safe = load("safe")
a = load("analytics")


@pytest.mark.parametrize(
    "value", ["r-96677", "abc123", "A", "a_b-c", "x" * 64, "-x", "_x", "-", "80364472-08c1-49ca-a7f6-baf22234283d"]
)
def test_plain_refract_ids_are_accepted(value):
    assert safe.valid_refract_id(value)


@pytest.mark.parametrize("value", ["", "../x", "a/b", "a?b", "a#b", "a b", "a\n", "x" * 65, "é", None, 5, ["a"], "%2e%2e", "a.b"])
def test_anything_that_could_change_a_path_is_refused(value):
    assert not safe.valid_refract_id(value)


def test_imdb_and_numeric_ids():
    assert safe.valid_imdb_id("tt0111161") and not safe.valid_imdb_id("tt") and not safe.valid_imdb_id("nm1") and not safe.valid_imdb_id("tt1/../")
    assert safe.valid_numeric_id(96677) and not safe.valid_numeric_id(0) and not safe.valid_numeric_id(-1)
    assert not safe.valid_numeric_id(True) and not safe.valid_numeric_id("5") and not safe.valid_numeric_id(10**10)


def test_text_for_a_log_is_one_short_line():
    text = safe.clean_text("a\nb\r\nc\x00d e" + "x" * 500, 50)
    assert "\n" not in text and "\r" not in text and "\x00" not in text and " " not in text
    assert len(text) == 50 and text.endswith("…")
    assert safe.clean_text("  short  ") == "short"


@pytest.mark.parametrize("path", ["/abc.jpg", "/A1_b-2.png", "/x.webp", "/96677.jpg"])
def test_tmdb_image_paths_are_accepted(path):
    assert a.image_path(path) == path


@pytest.mark.parametrize("path", ["javascript:alert(1)", "//evil.example/x.jpg", "https://evil.example/x.jpg", "/../x.jpg", "/a/b.jpg", "/x.jpg?q=1", "/x.svg", "x.jpg", "", None, 5, ["/x.jpg"], "/" + "a" * 80 + ".jpg"])
def test_everything_else_is_dropped(path):
    assert a.image_path(path) is None


@pytest.mark.parametrize(
    ("url", "ok"),
    [
        ("https://image.tmdb.org/t/p/w185/abc.jpg", True),
        ("http://image.tmdb.org/t/p/w185/abc.jpg", False),
        ("https://evil.example/t/p/w185/abc.jpg", False),
        ("https://image.tmdb.org.evil.example/t/p/w185/abc.jpg", False),
        ("https://user@image.tmdb.org/t/p/w185/abc.jpg", False),
        ("https://image.tmdb.org:8443/t/p/w185/abc.jpg", False),
        ("https://image.tmdb.org/other/abc.jpg", False),
        ("https://image.tmdb.org/t/p/w185/abc.jpg?x=1", False),
        ("https://image.tmdb.org/t/p/w185/a\"onerror=x.jpg", False),
        ("javascript:alert(1)", False),
        ("data:image/svg+xml;base64,AAAA", False),
        (None, False),
        (5, False),
    ],
)
def test_only_https_urls_on_the_tmdb_image_host_pass(url, ok):
    assert safe.is_tmdb_image_url(url) is ok


def test_public_up_next_keeps_only_what_the_card_reads():
    item = {
        "show": {"title": "T\n" + "x" * 500, "year": 2020, "is_anime": True, "ids": {"refract": "r-1", "tmdb": 5, "evil": "x", "imdb": ["a"]}, "poster": "https://evil.example/a.png"},
        "next_episode": {"season": 1, "number": 2, "name": "N", "aired": True, "extra": "x", "is_season_finale": "yes"},
        "status": "in_progress",
        "aired_episodes": 10,
        "remaining_episodes": True,
        "poster_url": "https://evil.example/p.png",
        "internal_note": "x" * 20000,
    }
    out = a.public_up_next(item)
    assert set(out) == {"show", "next_episode", "status", "aired_episodes"}
    assert out["show"]["ids"] == {"refract": "r-1", "tmdb": 5}
    assert "\n" not in out["show"]["title"] and len(out["show"]["title"]) == 200
    assert out["next_episode"] == {"season": 1, "number": 2, "name": "N", "aired": True}
    assert a.public_up_next(None) == {} and a.public_up_next("x") == {} and a.public_up_next({"show": []}) == {}


def test_a_stored_profile_must_have_the_shape_that_is_written():
    good = {"v": 3, "day": "2026-11-14", "year": 2016, "poster": "/a.jpg", "runtime": 60.0, "episodes": 36, "genres": ["Drama"], "countries": [["US", "United States"]],
            "cast": [[800, "Evan", "/e.jpg"]], "directors": [], "writers": [[700, "Jon", None]]}
    assert a.valid_profile(good)
    assert a.valid_profile({"missing": True, "v": 3, "day": "2026-11-14"})
    for bad in (None, [], "x", {}, {**good, "day": None}, {**good, "v": "3"}, {**good, "cast": [[1]]}, {**good, "cast": [[1, "A", "https://evil.example/a.jpg"]]},
                {**good, "poster": "javascript:x"}, {**good, "genres": [1]}, {**good, "countries": [["US"]]}, {**good, "year": "2016"}, {**good, "runtime": float("nan")}):
        assert not a.valid_profile(bad), bad


def test_stored_details_must_have_the_shape_that_is_written():
    assert a.valid_details({"day": "2026-11-14"}) and a.valid_details({"day": "2026-11-14", "episodes": 36, "runtime": 45.5})
    for bad in (None, [], {"day": 5}, {"day": "2026-11-14", "episodes": "many"}, {"day": "2026-11-14", "runtime": True}):
        assert not a.valid_details(bad), bad


def test_the_id_rule_is_the_same_in_both_places():
    """analytics keeps its own copy (it is tested without the package): it must not drift."""
    assert a._REFRACT_ID_RE.pattern == safe.REFRACT_ID_RE.pattern
