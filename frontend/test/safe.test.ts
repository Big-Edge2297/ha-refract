import assert from "node:assert/strict";
import { test } from "node:test";
import { clampPercent, safeColor, steamImage, tmdbImage } from "../src/safe";

test("only https addresses on TMDB's image host pass", () => {
  assert.equal(tmdbImage("https://image.tmdb.org/t/p/w185/abc.jpg"), "https://image.tmdb.org/t/p/w185/abc.jpg");
  for (const bad of [
    "http://image.tmdb.org/t/p/w185/abc.jpg",
    "https://evil.example/t/p/w185/abc.jpg",
    "https://image.tmdb.org.evil.example/t/p/w185/abc.jpg",
    "https://user:pw@image.tmdb.org/t/p/w185/abc.jpg",
    "https://image.tmdb.org:8443/t/p/w185/abc.jpg",
    "https://image.tmdb.org/t/p/w185/abc.jpg?x=1",
    "https://image.tmdb.org/t/p/w185/abc.jpg#x",
    "https://image.tmdb.org/t/p/w185/a%22b.jpg",
    'https://image.tmdb.org/t/p/w185/a"b.jpg',
    "https://image.tmdb.org/t/p/../x.jpg",
    "https://image.tmdb.org/other/abc.jpg",
    "https://IMAGE.tmdb.org/t/p/w185/abc.jpg",
    "javascript:alert(1)",
    "data:image/svg+xml,<svg onload=alert(1)>",
    "//image.tmdb.org/t/p/w185/abc.jpg",
    "",
    null,
    undefined,
    5,
    ["https://image.tmdb.org/t/p/w185/abc.jpg"],
    "https://image.tmdb.org/t/p/w185/" + "a".repeat(400) + ".jpg",
  ]) {
    assert.equal(tmdbImage(bad), undefined, String(bad).slice(0, 60));
  }
});

test("colours: hex, rgb(), hsl(), variables and names pass; anything with more CSS in it does not", () => {
  for (const ok of ["#fff", "#FFFF", "#12ab9f", "#12ab9f80", "rgb(1, 2, 3)", "rgba(1,2,3,.5)", "hsl(120 50% 40%)", "hsl(120deg 50% 40% / 0.5)", "var(--primary-color)", "var(--a, #fff)", "red", "RebeccaPurple"]) {
    assert.equal(safeColor(ok), ok, ok);
  }
  assert.equal(safeColor("  #fff  "), "#fff");
  for (const bad of ["red;background:url(https://evil.example/x)", "url(https://evil.example/x)", "#ggg", "#12345", "rgb(1,2,3);x:y", "rgb(url(x))", "var(--a);x", "var(--a, url(x))", "expression(alert(1))", "red !important", "a b", "{}", "", " ", "x".repeat(100), null, 5, undefined, {}]) {
    assert.equal(safeColor(bad), undefined, String(bad).slice(0, 40));
  }
});

test("a bar width stays between 0 and 100", () => {
  assert.equal(clampPercent(50), 50);
  assert.equal(clampPercent(-5), 0);
  assert.equal(clampPercent(1e9), 100);
  assert.equal(clampPercent(NaN), 0);
  assert.equal(clampPercent(Infinity), 0);
});

test("only Steam store images on Steam's image host pass", () => {
  const good = [
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/library_600x900.jpg",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/library_600x900.jpg?t=1794488577",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1867240/31dd6ce5538a3064749d769527656f9002a382b0/library_capsule.jpg?t=1",
  ];
  for (const url of good) assert.equal(steamImage(url), url);
  for (const bad of [
    "http://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/library_600x900.jpg",
    "https://shared.akamai.steamstatic.com.evil.example/store_item_assets/steam/apps/1/library_600x900.jpg",
    "https://cdn.akamai.steamstatic.com/steam/apps/1/library_600x900.jpg",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/../x.jpg",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/abc/library_600x900.jpg",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/library_600x900.jpg?t=1&x=2",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/library_600x900.jpg#x",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/library_600x900.svg",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/a%22b.jpg",
    "https://user:pw@shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/library_600x900.jpg",
    "javascript:alert(1)",
    "",
    null,
    5,
  ]) {
    assert.equal(steamImage(bad), undefined, String(bad).slice(0, 80));
  }
});
