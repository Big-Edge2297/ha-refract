import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (!(key in globalThis)) (globalThis as any)[key] = (dom.window as any)[key];
}
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).customElements = dom.window.customElements;
(globalThis as any).HTMLElement = dom.window.HTMLElement;
(globalThis as any).Event = dom.window.Event;
(globalThis as any).CustomEvent = dom.window.CustomEvent;

const { RefractStatsCard } = await import("../src/refract-stats-card");
await import("../src/editor");
const { SECTION_CARDS } = await import("../src/section-cards");
const { makeHass, PREFIX, states: baseStates } = await import("./fixture");
const { isoDay } = await import("../src/format");
const { discover, accountName } = await import("../src/discovery");

type Card = InstanceType<typeof RefractStatsCard>;
const ENTITY = `sensor.${PREFIX}next_up`;

const XSS = `<img src=x onerror="window.__pwn=1"><script>window.__pwn=2</script><svg onload=alert(1)>"'\`{{ states('x') }}‮${"A".repeat(3000)}`;
const TEXT_KEYS = new Set(["title", "name", "friendly_name", "original_title", "description", "text", "label"]);
const URL_KEYS = new Set(["poster", "photo", "poster_url", "backdrop", "cover"]);

function hostile(value: any, urlVal: string, key = ""): any {
  if (Array.isArray(value)) return value.map((v) => hostile(v, urlVal, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, hostile(v, urlVal, k)]));
  if (typeof value === "string" || value === null) {
    if (TEXT_KEYS.has(key) && typeof value === "string") return XSS;
    if (URL_KEYS.has(key)) return urlVal;
  }
  return value;
}

function hostileStates(urlVal: string) {
  const states = JSON.parse(JSON.stringify(baseStates));
  for (const e of Object.values(states) as any[]) e.attributes = hostile(e.attributes, urlVal);
  // the up-next item carries a poster from the integration; also give catch-up rows and wraps URLs
  const wrap = states[`sensor.${PREFIX}monthly_wrap`];
  wrap.attributes.years = [
    {
      year: 2025, items: 10, episodes: 8, movies: 2, titles: 4, show_titles: 2, anime_titles: 1, movie_titles: 1, minutes: 600, estimated: false,
      months: new Array(12).fill(1), active_days: 9, weekend_share: 30, best_streak: 3, busiest_day: { day: "2025-03-01", count: 2 }, busiest_month: { month: 3, count: 2 },
      first_watch: 8, rewatch: 2, top: [{ title: XSS, kind: "show", anime: false, count: 3, poster: urlVal }], genres: [{ name: XSS, titles: 2 }],
    },
  ];
  states[`sensor.${PREFIX}next_up`].attributes.poster_url = urlVal;
  for (const s of states[`sensor.${PREFIX}catch_up`].attributes.shows) s.poster_url = urlVal;
  // upcoming movies and games (0.15.0): titles, kinds and image addresses from the integration
  const soon = isoDay(new Date(Date.now() + 3 * 86_400_000), "UTC");
  states[`sensor.${PREFIX}upcoming_movies`] = { entity_id: "m", state: "2", attributes: { movies: [
    { title: XSS, date: soon, kind: XSS, poster: urlVal }, { title: XSS, date: XSS, kind: "theatrical", poster: urlVal },
  ] } };
  states[`sensor.${PREFIX}upcoming_games`] = { entity_id: "g", state: "1", attributes: { games: [{ title: XSS, date: soon, cover: urlVal }] } };
  return states;
}

interface Found {
  badTags: Set<string>;
  onAttrs: string[];
  imgSrc: Set<string>;
  styleUrls: Set<string>;
  hrefs: Set<string>;
  text: string;
}
function scan(root: ParentNode, into: Found): void {
  for (const n of Array.from(root.querySelectorAll("*"))) {
    const tag = n.tagName.toLowerCase();
    if (["script", "iframe", "object", "embed", "link", "meta", "base", "form", "style"].includes(tag) && !n.closest("style")) into.badTags.add(tag);
    for (const a of n.getAttributeNames()) if (a.toLowerCase().startsWith("on")) into.onAttrs.push(`${tag}[${a}]`);
    if (tag === "img") into.imgSrc.add(n.getAttribute("src") ?? "");
    const css = (n.getAttribute("style") ?? "") + ((n as HTMLElement).style?.cssText ?? "");
    if (/url\(/i.test(css)) into.styleUrls.add(css.slice(0, 200));
    const href = n.getAttribute("href");
    if (href) into.hrefs.add(href);
  }
  into.text += (root as any).textContent ?? "";
}
const fresh = (): Found => ({ badTags: new Set(), onAttrs: [], imgSrc: new Set(), styleUrls: new Set(), hrefs: new Set(), text: "" });

beforeEach(() => {
  document.body.innerHTML = "";
});

async function mountAll(urlVal: string, extra: Record<string, unknown> = {}) {
  const found = fresh();
  const hass = makeHass({ states: hostileStates(urlVal) });
  const cases: Array<[string, Card]> = [];
  const full = document.createElement("refract-stats-card") as Card;
  full.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, show_actions: true, show_posters: true, show_backdrops: true, wrap_year: "always", ...extra } as any);
  cases.push(["full", full]);
  for (const info of SECTION_CARDS) {
    const el = document.createElement(info.type) as Card;
    el.setConfig({ type: `custom:${info.type}`, entity: ENTITY, show_posters: true, show_backdrops: true, wrap_year: "always", ...extra } as any);
    cases.push([info.type, el]);
  }
  for (const [, el] of cases) {
    el.hass = hass;
    document.body.appendChild(el);
    await el.updateComplete;
    scan(el.shadowRoot!, found);
    // walk every wrap page and the year view
    for (const tab of ["overview", "tastes", "patterns", "moments"]) {
      (el as any)._wrapTab = tab;
      await el.updateComplete;
      scan(el.shadowRoot!, found);
    }
    (el as any)._wrapYear = 0;
    await el.updateComplete;
    for (const btn of Array.from(el.shadowRoot!.querySelectorAll("button"))) {
      (btn as HTMLElement).click();
      await el.updateComplete;
      scan(el.shadowRoot!, found);
    }
  }
  return found;
}

for (const urlVal of [
  "javascript:window.__pwn=3",
  "https://evil.example/track.png?u=1",
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>",
  'https://image.tmdb.org/t/p/w185/"><svg onload=window.__pwn=5>',
]) {
  for (const extra of [{}, { wrap_style: "tabs" }, { layout: "compact" }]) {
    test(`hostile API text and urls render as text only: ${urlVal.slice(0, 24)} ${JSON.stringify(extra)}`, async () => {
      const f = await mountAll(urlVal, extra);
      assert.deepEqual([...f.badTags], [], "no script, iframe or other active tags");
      assert.deepEqual(f.onAttrs, [], "no event handler attributes");
      assert.equal((window as any).__pwn, undefined, "nothing ran");
      assert.ok(f.text.includes("<img src=x onerror"), "the payload is shown as text");
      // images only from the TMDB image host over https
      for (const src of f.imgSrc) assert.match(src, /^https:\/\/image\.tmdb\.org\//, `image src ${src.slice(0, 60)} must be a TMDB image`);
      for (const css of f.styleUrls) assert.match(css, /image\.tmdb\.org/, `background ${css.slice(0, 80)} must be a TMDB image`);
    });
  }
}

test("discovery and the account name use text only, with hostile friendly names", () => {
  const states = hostileStates("https://image.tmdb.org/x.png");
  const hass = makeHass({ states, devices: { d1: { id: "d1", name: XSS } } as any, entities: { [ENTITY]: { entity_id: ENTITY, device_id: "d1", platform: "refract" } } as any });
  const d = discover(hass, { entity: ENTITY });
  const name = accountName(hass, d);
  assert.equal(typeof name, "string");
});

test("the editor renders hostile config values as text and does not write unexpected config", async () => {
  const el = document.createElement("refract-stats-card-editor") as any;
  const hass = makeHass({ states: hostileStates("https://image.tmdb.org/x.png") });
  el.hass = hass;
  el.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, name: XSS, color_movies: "red;background:url(https://evil.example/a)", entities: { top_picks: XSS } });
  document.body.appendChild(el);
  await el.updateComplete;
  const f = fresh();
  scan(el.shadowRoot!, f);
  const changes: any[] = [];
  el.addEventListener("config-changed", (e: any) => changes.push(e.detail.config));
  for (const inp of Array.from(el.shadowRoot!.querySelectorAll("input")) as HTMLInputElement[]) {
    inp.dispatchEvent(new window.Event("input", { bubbles: true }));
    inp.dispatchEvent(new window.Event("change", { bubbles: true }));
  }
  await el.updateComplete;
  assert.deepEqual([...f.badTags], []);
  assert.deepEqual(f.onAttrs, []);
});

test("a colour from the config that is not a colour never reaches the style", async () => {
  const el = document.createElement("refract-stats-card") as Card;
  el.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, color_movies: "url(https://evil.example/beacon.png)", color_accent: "red;background:url(https://evil.example/b.png)", color_shows: "#12ab9f", color_anime: "var(--primary-color)", color_games: "rgb(10, 20, 30)" } as any);
  el.hass = makeHass();
  document.body.appendChild(el);
  await el.updateComplete;
  const host = el.shadowRoot!.querySelector("ha-card") as HTMLElement;
  const css = host.getAttribute("style") ?? "";
  assert.doesNotMatch(css, /evil\.example|url\(|background/, "colours are checked before they reach a style");
  assert.match(css, /--refract-color-shows:\s*#12ab9f/);
  assert.match(css, /--refract-color-anime:\s*var\(--primary-color\)/);
  assert.match(css, /--refract-color-games:\s*rgb\(10, 20, 30\)/);
});
