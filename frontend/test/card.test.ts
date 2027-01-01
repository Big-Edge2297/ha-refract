import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (!(key in globalThis)) (globalThis as any)[key] = (dom.window as any)[key];
}
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).customElements = dom.window.customElements;
(globalThis as any).HTMLElement = dom.window.HTMLElement;
// Node ships its own Event/CustomEvent; jsdom elements need jsdom's.
(globalThis as any).Event = dom.window.Event;
(globalThis as any).CustomEvent = dom.window.CustomEvent;

const { RefractStatsCard } = await import("../src/refract-stats-card");
await import("../src/editor");
const { makeHass, PREFIX, last7Days, catchUpShows, westworld, lupin, states: baseStates } = await import("./fixture");
const { weekdayName } = await import("../src/format");
const { SECTION_CARDS } = await import("../src/section-cards");
const { resolveLayout } = await import("../src/types");

type Card = InstanceType<typeof RefractStatsCard>;
const ENTITY = `sensor.${PREFIX}next_up`;

const BARS = { library_style: "bar", watch_time_style: "bar" };

async function mount(config: Record<string, unknown>, hass = makeHass()): Promise<Card> {
  const el = document.createElement("refract-stats-card") as Card;
  el.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, ...config } as any);
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}
const text = (el: Card) => (el.shadowRoot!.querySelector("ha-card")?.textContent ?? "").replace(/\s+/g, " ").trim();
const click = async (el: Card, node: Element | null) => {
  assert.ok(node, "element to click exists");
  (node as HTMLElement).click();
  await el.updateComplete;
};

beforeEach(() => {
  document.body.innerHTML = "";
  window.localStorage.clear();
});

const tileLabels = (el: Card) => [...el.shadowRoot!.querySelectorAll(".tiles .tile")].map((x) => x.querySelector(".label")!.textContent!.trim());
const withoutStats = (...keys: string[]) =>
  makeHass({ states: Object.fromEntries(Object.entries(baseStates).filter(([id]) => !keys.some((k) => id.endsWith(`_${k}`)))) });

/** The colors of a blended bar, in order (the bar is one gradient, so there are no segments to count). */
function barColors(bar: Element): string[] {
  const first = bar.getAttribute("style")!.split(";")[0];
  return [...new Set(first.match(/var\(--c-[a-z-]+\)/g) ?? [])];
}


test("the top tiles: Titles, Movies, TV Shows, Anime, Games and Episodes, in a grid of three", async () => {
  const el = await mount({});
  assert.deepEqual(tileLabels(el), ["Titles", "Movies", "TV Shows", "Anime", "Games", "Episodes"]);
  const tiles = el.shadowRoot!.querySelector<HTMLElement>(".tiles")!;
  assert.match(tiles.getAttribute("style")!, /--cols:3/);
  assert.equal(el.shadowRoot!.querySelectorAll(".tiles .caption").length, 0, "the tiles are a label and a number, nothing under them");
  const tiles6 = [...el.shadowRoot!.querySelectorAll(".tiles .tile")].map((x) => x.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(tiles6, ["Titles 896", "Movies 661", "TV Shows 171", "Anime 1", "Games 4", "Episodes 7,959"]);
  assert.doesNotMatch(text(el), /total watched|total played/);
});

test("TV Shows and Anime count the different titles watched, not the episodes; Games the games played", async () => {
  const hass = makeHass({
    states: {
      ...baseStates,
      [`sensor.${PREFIX}stats_shows_titles`]: { entity_id: "a", state: "171", attributes: {} },
      [`sensor.${PREFIX}stats_anime_titles`]: { entity_id: "b", state: "1", attributes: {} },
      [`sensor.${PREFIX}stats_shows_episodes_watched`]: { entity_id: "d", state: "7699", attributes: {} },
      [`sensor.${PREFIX}stats_anime_episodes_watched`]: { entity_id: "e", state: "291", attributes: {} },
      [`sensor.${PREFIX}stats_games_played`]: { entity_id: "c", state: "0", attributes: {} },
    },
  });
  const t = text(await mount({}, hass));
  assert.match(t, /TV Shows 171\b/);
  assert.match(t, /Anime 1\b/);
  assert.doesNotMatch(t, /TV Shows 7,699/, "the episode count is not the TV Shows tile");
  assert.match(t, /Games 0\b/, "zero is still shown");
  assert.match(t, /Episodes 7,990/, "the episodes tile still adds up the episodes");
});

test("the TV Shows and Anime tiles do not depend on the episode sensors", async () => {
  const el = await mount({}, withoutStats("stats_shows_episodes_watched", "stats_anime_episodes_watched"));
  assert.deepEqual(tileLabels(el), ["Titles", "Movies", "TV Shows", "Anime", "Games"], "only the Episodes tile goes");
  assert.match(text(el), /TV Shows 171\b/);
});

test("tiles without a sensor are left out and the grid adapts", async () => {
  const noGames = await mount({}, withoutStats("stats_games_played"));
  assert.deepEqual(tileLabels(noGames), ["Titles", "Movies", "TV Shows", "Anime", "Episodes"]);
  assert.match(noGames.shadowRoot!.querySelector(".tiles")!.getAttribute("style")!, /--cols:3/);

  const four = await mount({}, withoutStats("stats_games_played", "stats_anime_titles"));
  assert.deepEqual(tileLabels(four), ["Titles", "Movies", "TV Shows", "Episodes"]);
  assert.match(four.shadowRoot!.querySelector(".tiles")!.getAttribute("style")!, /--cols:2/);
});

test("the new tiles are translated", async () => {
  const hass = Object.assign(makeHass(), { locale: { language: "de", time_zone: "server" }, language: "de" }) as any;
  const el = await mount({}, hass);
  assert.deepEqual(tileLabels(el).slice(0, 5), ["Titel", "Filme", "Serien", "Anime", "Spiele"]);
  assert.doesNotMatch(text(el), /insgesamt gesehen|insgesamt gespielt/, "no wording under the tiles");
});

test("renders the hero with human durations", async () => {
  const el = await mount({ fun_stat_mode: "months" });
  const t = text(el);
  assert.match(t, /Refract Codex/);
  assert.match(t, /Total watch time 8 mo 23 d 2 h/, "383,908 minutes: 8 months, 23 days, 2 hours");
  assert.match(t, /Titles 896/);
  assert.match(t, /Movies 661/);
  assert.match(t, /TV Shows 171\b/);
  assert.match(t, /Anime 1\b/);
  assert.match(t, /Games 4\b/);
  assert.match(t, /Episodes 7,959/);
  assert.doesNotMatch(t, /Movies seen/);
  assert.match(t, /That's about 8\.8 months of nonstop viewing/);
  assert.doesNotMatch(t, /383,908|298,044|78,542|7,322/, "raw minutes never reach the card");
});

test("library status bar and watch-time split", async () => {
  const el = await mount(BARS);
  const t = text(el);
  assert.match(t, /Library Watched · 803/);
  assert.match(t, /Up to Date · 23/);
  assert.match(t, /Watching · 3/);
  assert.match(t, /Plan to Watch · 63/);
  assert.match(t, /Other · 4/);
  assert.equal(el.shadowRoot!.querySelector("svg.donut"), null, "the donut is gone");
  assert.match(t, /6mo 24d 8h/);
  assert.match(t, /1mo 24d 2h/);
  assert.match(t, /5d 2h/);
  assert.match(t, /7d 17h/);
  assert.match(t, /TV shows · 75%/);
  assert.match(t, /Movies · 20%/);
  assert.match(t, /Anime · 2%/);
  assert.match(t, /Games · 3%/);
});

function withStatuses(byStatus: Record<string, number>) {
  const key = `sensor.${PREFIX}library_total`;
  return makeHass({ states: { ...baseStates, [key]: { ...baseStates[key], attributes: { ...baseStates[key].attributes, by_status: byStatus } } } });
}

test("library shows every status Refract reports, including on hold and dropped", async () => {
  const el = await mount(BARS, withStatuses({ completed: 803, up_to_date: 23, in_progress: 3, planned: 64, on_hold: 2, dropped: 2 }));
  const t = text(el);
  assert.match(t, /Watched · 803/);
  assert.match(t, /Plan to Watch · 64/);
  assert.match(t, /On Hold · 2/);
  assert.match(t, /Dropped · 2/);
  assert.doesNotMatch(t, /Other/);
  assert.equal(barColors(el.shadowRoot!.querySelector(".status-bar")!).length, 6, "one color per status in the bar");
  const legend = [...el.shadowRoot!.querySelectorAll(".status-legend .swatch")].map((x) => x.getAttribute("style"));
  assert.match(legend[4]!, /--c-on-hold/);
  assert.match(legend[5]!, /--c-dropped/);
});

test("library statuses: aliases merge, empty ones are skipped and unknown ones get a readable name", async () => {
  const el = await mount(BARS, withStatuses({ completed: 5, paused: 1, on_hold: 2, never: 0, "waiting-room": 3 }));
  const t = text(el);
  assert.match(t, /Watched · 5/);
  assert.match(t, /On Hold · 3/, "paused and on_hold are the same status");
  assert.match(t, /Waiting room · 3/);
  assert.doesNotMatch(t, /Never/);
});

test("library list style mirrors the Refract app's breakdown, with its wording and percentages", async () => {
  const el = await mount(
    { library_style: "list", watch_time_style: "bar" },
    withStatuses({ completed: 802, up_to_date: 23, in_progress: 3, planned: 64, on_hold: 2, dropped: 2 }),
  );
  const root = el.shadowRoot!;
  const rows = [...root.querySelectorAll(".stat-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(rows, ["Watched 802 90%", "Up to Date 23 3%", "Watching 3 0%", "Plan to Watch 64 7%", "On Hold 2 0%", "Dropped 2 0%"]);
  assert.equal(barColors(root.querySelector(".status-bar")!).length, 6, "the bar stays on top");
  assert.equal(root.querySelector(".status-legend"), null, "no legend in list style");
  const dots = [...root.querySelectorAll(".stat-dot")].map((d) => d.getAttribute("style"));
  assert.match(dots[0]!, /--c-completed/);
  assert.match(dots[5]!, /--c-dropped/);
});

test("library list style also works without per-status data (older integration)", async () => {
  const el = await mount({ library_style: "list", watch_time_style: "bar" });
  const rows = [...el.shadowRoot!.querySelectorAll(".stat-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
  assert.equal(rows[0], "Watched 803 90%");
  assert.match(rows[rows.length - 1], /^Other 4 /);
});

test("watch time and library are breakdown lists by default, and the bar is one setting away", async () => {
  const t = await mount({});
  assert.ok(t.shadowRoot!.querySelectorAll(".stat-row").length > 6, "list rows for both");
  assert.equal(t.shadowRoot!.querySelector(".status-legend"), null);
  assert.ok((await mount(BARS)).shadowRoot!.querySelector(".status-legend"));
});

test("the library bar has a legend", async () => {
  const el = await mount(BARS);
  assert.ok(el.shadowRoot!.querySelector(".status-legend"));
  assert.equal(el.shadowRoot!.querySelector(".stat-row"), null);
});

const finishWith = (attributes: Record<string, unknown>, state = "100") =>
  makeHass({ states: { ...baseStates, [`sensor.${PREFIX}still_to_finish`]: { entity_id: "f", state, attributes } } });
const none = { count: 0, minutes: 0, episodes: 0, not_started: 0, started: 0, unknown_episodes: 0 };

test("still to finish shows just the total and a counter row per kind, with no extra wording", async () => {
  const el = await mount({});
  const panel = el.shadowRoot!.querySelector(".panel.finish")!;
  const t = panel.textContent!.replace(/\s+/g, " ").trim();
  assert.equal(t, "Still to finish 26 d 5 h About 5 years at your current pace 26 movies to finish 2d 2h 37 TV shows to finish 24d 3h");
  assert.doesNotMatch(t, /non-stop|Estimate|Not counting|episodes|not started/, "no extra wording besides the pace line");
  assert.equal(panel.querySelector(".finish-hours, .finish-note, .finish-sub"), null);
  const rows = [...panel.querySelectorAll(".finish-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(rows, ["26 movies to finish 2d 2h", "37 TV shows to finish 24d 3h"]);
  assert.match(panel.querySelectorAll(".finish-time")[0].getAttribute("style")!, /--c-movies/);
  assert.match(panel.querySelectorAll(".finish-time")[1].getAttribute("style")!, /--c-shows/);
});


test("still to finish says how long it takes at the current pace, and stays quiet without an average", async () => {
  const el = await mount({});
  assert.equal(el.shadowRoot!.querySelector(".finish-pace")!.textContent!.trim(), "About 5 years at your current pace");
  const noAverage = new Map(Object.entries(baseStates));
  const without = { ...baseStates } as Record<string, unknown>;
  delete without[`sensor.${PREFIX}average_per_week`];
  const el2 = await mount({}, makeHass({ states: without as typeof baseStates }));
  assert.equal(el2.shadowRoot!.querySelector(".finish-pace"), null, "no average per week, no pace");
  void noAverage;
});

test("average per week draws the weekly trend when the sensor has it, and nothing otherwise", async () => {
  const key = `sensor.${PREFIX}average_per_week`;
  const withWeekly = makeHass({
    states: { ...baseStates, [key]: { ...baseStates[key], attributes: { ...baseStates[key].attributes, weekly: [2, 3, 1, 4, 5, 3, 2, 6, 4, 5, 7, 3] } } },
  });
  const el = await mount({}, withWeekly);
  const svg = el.shadowRoot!.querySelector(".panel.average svg.spark")!;
  assert.ok(svg, "the trend line is drawn");
  assert.equal(svg.querySelector("polyline")!.getAttribute("points")!.split(" ").length, 12, "one point per week");
  assert.match(svg.getAttribute("aria-label")!, /last 12 weeks/);
  // stretched to the panel's width on a phone, with lines that keep their thickness and a round end point
  assert.equal(svg.getAttribute("preserveAspectRatio"), "none");
  assert.equal(svg.querySelector("polyline")!.getAttribute("vector-effect"), "non-scaling-stroke");
  assert.equal(svg.querySelector("circle"), null, "a circle would turn into an oval when stretched");
  // the end point sits outside the stretched svg, at the last point's place in percent
  const end = svg.parentElement!.querySelector(".spark-end") as HTMLElement;
  const [lx, ly] = svg.querySelector("polyline")!.getAttribute("points")!.split(" ").slice(-1)[0].split(",").map(Number);
  assert.ok(Math.abs(parseFloat(end.style.left) - (lx / 120) * 100) < 0.01, end.style.left);
  assert.ok(Math.abs(parseFloat(end.style.top) - (ly / 28) * 100) < 0.01, end.style.top);
  assert.equal((await mount({})).shadowRoot!.querySelector(".panel.average svg.spark"), null, "no weekly data, no line");
  const quiet = makeHass({
    states: { ...baseStates, [key]: { ...baseStates[key], attributes: { ...baseStates[key].attributes, weekly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] } } },
  });
  assert.equal((await mount({}, quiet)).shadowRoot!.querySelector(".panel.average svg.spark"), null, "an empty trend is not drawn");
});
test("still to finish adds an anime row only when there is anime, and uses singular wording", async () => {
  const hass = finishWith({
    movies: { count: 1, minutes: 100 },
    shows: { ...none, count: 1, episodes: 1, not_started: 1, minutes: 40 },
    anime: { ...none, count: 2, episodes: 24, started: 2, minutes: 600 },
    estimated: false,
    unknown_episode_shows: 0,
  }, "740");
  const el = await mount({}, hass);
  const panel = el.shadowRoot!.querySelector(".panel.finish")!;
  const rows = [...panel.querySelectorAll(".finish-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(rows, ["1 movie to finish 1h", "1 TV show to finish 40min", "2 anime to finish 10h"]);
});

test("still to finish stays quiet about shows without an episode count", async () => {
  const hass = finishWith({
    movies: { count: 0, minutes: 0 },
    shows: { ...none, count: 3, started: 1, not_started: 2, episodes: 6, unknown_episodes: 2, minutes: 240 },
    anime: none,
    estimated: true,
    unknown_episode_shows: 2,
  }, "240");
  const t = text(await mount({}, hass));
  assert.doesNotMatch(t, /Not counting|without an episode count/);
  assert.match(t, /3 TV shows to finish 4h/);
});

test("still to finish copes with no time data, nothing left, a missing sensor and its switch", async () => {
  const noTime = await mount({}, finishWith({ movies: { count: 4 }, shows: { ...none, count: 0 }, anime: none, estimated: true }, "unknown"));
  assert.equal(noTime.shadowRoot!.querySelector(".panel.finish"), null, "an unknown state hides the section");

  const noMinutes = await mount({}, finishWith({ movies: { count: 4, minutes: null }, shows: none, anime: none, estimated: true, unknown_episode_shows: 0 }, "0"));
  const panel = noMinutes.shadowRoot!.querySelector(".panel.finish")!;
  assert.equal(panel.querySelector(".finish-total"), null);
  assert.match(panel.textContent!, /4 movies to finish/);

  const empty = await mount({}, finishWith({ movies: none, shows: none, anime: none, estimated: false, unknown_episode_shows: 0 }, "0"));
  assert.match(empty.shadowRoot!.querySelector(".panel.finish")!.textContent!, /Nothing left to finish/);

  const { [`sensor.${PREFIX}still_to_finish`]: _gone, ...rest } = baseStates;
  assert.equal((await mount({}, makeHass({ states: rest }))).shadowRoot!.querySelector(".panel.finish"), null, "older integration");
  assert.equal((await mount({ show_still_to_finish: false })).shadowRoot!.querySelector(".panel.finish"), null);
  assert.ok((await mount({ layout: "compact" })).shadowRoot!.querySelector(".panel.finish"), "compact shows it");
  assert.equal((await mount({ layout: "full", show_still_to_finish: false })).shadowRoot!.querySelector(".panel.finish") !== null, true, "full ignores the switches");
});

test("watch time breakdown list mirrors the library list: bar on top, one row per kind with time and share", async () => {
  const el = await mount({ watch_time_style: "list" });
  const root = el.shadowRoot!;
  const panel = [...root.querySelectorAll(".panel")].find((p) => p.querySelector(".label")?.textContent === "Time spent")!;
  const rows = [...panel.querySelectorAll(".stat-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(rows, ["TV shows 6mo 24d 8h 75%", "Movies 1mo 24d 2h 20%", "Anime 5d 2h 2%", "Games 7d 17h 3%"]);
  assert.equal(barColors(panel.querySelector(".stack")!).length, 4, "the bar stays on top");
  assert.equal(panel.querySelector(".watch-cols"), null, "no columns in list style");
  assert.match(panel.querySelectorAll(".stat-dot")[1].getAttribute("style")!, /--c-movies/);
});

test("watch time bar: percentage after the title with a dot, no brackets", async () => {
  const el = await mount(BARS);
  assert.ok(el.shadowRoot!.querySelector(".watch-cols"));
  assert.equal([...el.shadowRoot!.querySelectorAll(".panel")].filter((p) => p.querySelector(".label")?.textContent === "Time spent")[0].querySelector(".stat-row"), null);
  assert.match(text(el), /TV shows · 75%/);
});

const timeSpent = (el: Card) => [...el.shadowRoot!.querySelectorAll(".panel")].find((p) => p.querySelector(".label")?.textContent === "Time spent")!;
const withoutGames = (minutes?: string) => {
  const states: Record<string, any> = { ...baseStates };
  const key = `sensor.${PREFIX}stats_games_play_minutes`;
  if (minutes === undefined) delete states[key];
  else states[key] = { ...states[key], state: minutes };
  return makeHass({ states });
};

test("the watch time section is called Time spent and has the games as a fourth bar with its own color", async () => {
  for (const style of ["list", "bar"] as const) {
    const panel = timeSpent(await mount({ watch_time_style: style }));
    assert.ok(panel, `${style}: the section is titled Time spent`);
    assert.equal(barColors(panel.querySelector(".stack")!).length, 4, `${style}: four colors`);
    assert.equal(barColors(panel.querySelector(".stack")!)[3], "var(--c-games)");
    assert.match(panel.querySelector(".stack")!.getAttribute("style")!, /^background:linear-gradient\(to right,/, `${style}: one blended gradient`);
    assert.match(panel.querySelector(".stack")!.getAttribute("aria-label")!, /TV shows 75%, Movies 20%, Anime 2%, Games 3%/);
    assert.match(panel.textContent!, /Games/);
    assert.match(panel.textContent!, /7d 17h/);
  }
  assert.doesNotMatch(text(await mount({})), /Watch time TV shows|Watch time split/);
  const games = timeSpent(await mount({ watch_time_style: "list" })).querySelectorAll(".stat-dot")[3];
  assert.match(games.getAttribute("style")!, /--c-games/);
});

test("four kinds in the compact bar sit in a two by two grid, three keep their row", async () => {
  assert.ok(timeSpent(await mount(BARS)).querySelector(".watch-cols.four"));
  assert.equal(timeSpent(await mount(BARS, withoutGames("0"))).querySelector(".watch-cols.four"), null);
});

test("the games row is left out when there is no time played, and the shares are those of the rest", async () => {
  for (const hass of [withoutGames("0"), withoutGames(undefined), withoutGames("unavailable")]) {
    const panel = timeSpent(await mount({ watch_time_style: "list" }, hass));
    const rows = [...panel.querySelectorAll(".stat-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
    assert.deepEqual(rows, ["TV shows 6mo 24d 8h 78%", "Movies 1mo 24d 2h 20%", "Anime 5d 2h 2%"]);
    assert.equal(barColors(panel.querySelector(".stack")!).length, 3);
  }
});

test("the games color can be set, and the section name is Time spent everywhere", async () => {
  const el = await mount({ color_games: "#ff00aa" });
  assert.match(el.shadowRoot!.querySelector("ha-card")!.getAttribute("style")!, /--refract-color-games:\s*#ff00aa/);
  const info = SECTION_CARDS.find((c) => c.section === "watch_time")!;
  assert.equal(info.name, "Refract: Time spent");
  assert.match(info.description, /games/);
  const single = await sectionCard(info.type);
  assert.match(plain(single), /Time spent/);
  assert.match(plain(single), /Games/);
});

test("Time spent and the games row are translated", async () => {
  const titles: Record<string, [string, string]> = {
    de: ["Verbrachte Zeit", "Spiele"], es: ["Tiempo dedicado", "Juegos"], fr: ["Temps passé", "Jeux"], it: ["Tempo dedicato", "Giochi"],
    nl: ["Bestede tijd", "Games"], pl: ["Spędzony czas", "Gry"], pt: ["Tempo dedicado", "Jogos"],
  };
  for (const [lang, [title, games]] of Object.entries(titles)) {
    const panel = [...(await mount({}, inLanguage(lang))).shadowRoot!.querySelectorAll(".panel")].find((p) => p.querySelector(".label")?.textContent === title);
    assert.ok(panel, `${lang}: titled ${title}`);
    assert.match(panel!.textContent!, new RegExp(games), `${lang}: ${games}`);
  }
});

test("the editor offers the watch time style and the still to finish switch", async () => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, layout: "custom" });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  const names: string[] = [];
  const walk = (schema: any[]) => schema.forEach((f) => (f.schema ? walk(f.schema) : names.push(f.name)));
  // the custom layout splits the form around the section order, so look at every form
  editor.shadowRoot.querySelectorAll("ha-form").forEach((form: any) => walk(form.schema));
  assert.ok(names.includes("watch_time_style") && names.includes("show_still_to_finish") && names.includes("library_style"));
  assert.ok(names.includes("color_games"), "a color for the games");
});

test("the editor lists the settings in rows: layout and duration, watch time and library style, then the row counts", async () => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  const grid = editor.shadowRoot.querySelector("ha-form").schema.find((f: any) => f.type === "grid");
  assert.deepEqual(
    grid.schema.map((f: any) => f.name),
    ["layout", "duration_format", "watch_time_style", "library_style", "queue_length", "airing_length", "upcoming_length"],
  );
});

test("sections appear in the designed order", async () => {
  const t = text(await mount({ show_actions: false }));
  const order = ["Total watch time", "Time spent TV shows", "Library Watched", "Still to finish", "Streak", "Average per week", "Last 7 days", "Next up", "Catch-up backlog", "Airing this week"];
  const at = order.map((label) => t.indexOf(label));
  assert.ok(at.every((i) => i >= 0), `all sections render: ${at}`);
  assert.deepEqual([...at].sort((x, y) => x - y), at, "in order");
});

test("still to finish total looks exactly like Total watch time: same markup, written-out units in days and hours, no accent color", async () => {
  const el = await mount({ duration_format: "days_hours" });
  const hero = el.shadowRoot!.querySelector(".hero-main .big")!;
  const finish = el.shadowRoot!.querySelector(".panel.finish .big")!;
  const norm = (n: Element) => n.textContent!.replace(/\s+/g, " ").trim();
  assert.equal(norm(hero), "266 days 14 hours");
  assert.equal(norm(finish), "26 days 5 hours");
  const shape = (n: Element) => [...n.querySelectorAll(".part")].map((p) => [...p.children].map((c) => c.className.trim()).join("|"));
  assert.deepEqual(shape(finish), shape(hero), "same part, number and unit structure");
  const css = String((RefractStatsCard as any).styles.cssText);
  assert.doesNotMatch(css, /\.finish-big\s+\.num/, "the numbers aren't recolored");
  assert.doesNotMatch(css, /\.finish-big\s+\.unit/, "the units aren't resized");
});

test("still to finish says days and hours in the other duration formats too", async () => {
  const hours = await mount({ duration_format: "hours" });
  assert.equal(hours.shadowRoot!.querySelector(".panel.finish .big")!.textContent!.replace(/\s+/g, " ").trim().replace(/\d+/, "N"), "N hours");
});

test("by default still to finish sits below the library and above the streak", async () => {
  const { resolveSectionOrder } = await import("../src/types");
  const order = resolveSectionOrder(undefined);
  assert.ok(order.indexOf("library") < order.indexOf("still_to_finish"));
  assert.ok(order.indexOf("still_to_finish") < order.indexOf("streak"));
  assert.equal(order.indexOf("still_to_finish") - order.indexOf("library"), 1, "right below the library");
  assert.equal(order.indexOf("streak") - order.indexOf("still_to_finish"), 1, "right above the streak");
});

test("streak and average sit side by side by default", async () => {
  const el = await mount({});
  const rows = [...el.shadowRoot!.querySelectorAll(".grid")];
  assert.equal(rows.length, 1);
  assert.match(rows[0].textContent!, /Streak.*Average per week/s);
});

test("section_order rearranges the sections", async () => {
  const el = await mount({
    show_actions: false,
    section_order: ["airing", "next_up", "hero", "average", "library"],
  });
  const t = text(el);
  const labels = ["Airing this week", "Next up", "Total watch time", "Average per week", "Library Watched", "Time spent TV shows", "Still to finish", "Streak", "Last 7 days", "Catch-up backlog"];
  const at = labels.map((label) => t.indexOf(label));
  assert.ok(at.every((i) => i >= 0), `all sections render: ${at}`);
  assert.deepEqual([...at].sort((x, y) => x - y), at, "listed sections first, the rest in the default order");
  assert.ok(t.indexOf("Refract Codex") < t.indexOf("Airing this week"), "header stays on top");
});

test("streak and average share a row only when they are neighbours", async () => {
  const together = await mount({ section_order: ["average", "streak"] });
  const rows = together.shadowRoot!.querySelectorAll(".grid");
  assert.equal(rows.length, 1);
  assert.match(rows[0].textContent!, /Average per week.*Streak/s);

  const apart = await mount({ section_order: ["streak", "library", "average"] });
  assert.equal(apart.shadowRoot!.querySelectorAll(".grid").length, 2, "one row each when separated");
});

test("section_order ignores unknown and duplicate entries and still honours show_* switches", async () => {
  const { resolveSectionOrder, SECTION_IDS } = await import("../src/types");
  assert.deepEqual(resolveSectionOrder(undefined), [...SECTION_IDS]);
  assert.deepEqual(resolveSectionOrder("nope"), [...SECTION_IDS]);
  const mixed = resolveSectionOrder(["airing", "bogus", "airing", "hero"]);
  assert.deepEqual(mixed.slice(0, 2), ["airing", "hero"]);
  assert.equal(mixed.length, SECTION_IDS.length);

  const t = text(await mount({ section_order: ["airing", "hero"], show_airing: false }));
  assert.doesNotMatch(t, /Airing this week/);
  assert.match(t, /Total watch time/);
});

test("compact ignores section_order and the switches; custom follows both", async () => {
  const compact = text(await mount({ layout: "compact", section_order: ["next_up", "hero"], show_hero: false }));
  const at = ["Total watch time", "Still to finish", "Next up"].map((l) => compact.indexOf(l));
  assert.deepEqual([...at].sort((x, y) => x - y), at, "default order");
  assert.ok(at.every((i) => i >= 0));
  const custom = text(await mount({ layout: "custom", section_order: ["next_up", "streak", "hero"], show_still_to_finish: false }));
  const c = ["Next up", "Streak", "Total watch time"].map((l) => custom.indexOf(l));
  assert.ok(c.every((i) => i >= 0), `custom sections render: ${c}`);
  assert.deepEqual([...c].sort((x, y) => x - y), c);
  assert.doesNotMatch(custom, /Still to finish/);
});

test("the fun stat is a highlighted pill under the big number", async () => {
  const el = await mount({ fun_stat_mode: "months" });
  const fun = el.shadowRoot!.querySelector(".hero-main .fun");
  assert.ok(fun, "inside the main hero block");
  assert.match(fun!.textContent!, /8\.8 months of nonstop viewing/);
  const off = await mount({ fun_stat: false });
  assert.equal(off.shadowRoot!.querySelector(".fun"), null);
});

test("next up", async () => {
  const el = await mount({});
  const t = text(el);
  assert.match(t, /Next up Westworld 2016/);
  assert.match(t, /S1 E7 · Trompe L'Oeil/);
  assert.match(t, /6 of 36 aired episodes/);
  assert.match(t, /30 remaining/);
  assert.equal(el.shadowRoot!.querySelector(".poster"), null, "no poster without a TMDB key");
});

test("streak is always dots, with the longest streak underneath", async () => {
  const el = await mount({});
  assert.equal(el.shadowRoot!.querySelector("svg.gauge"), null);
  assert.equal(el.shadowRoot!.querySelectorAll(".dot").length, 7);
  assert.match(text(el), /Streak 6 days/);
  assert.match(text(el), /Longest: 24 days/);
});

test("the old streak options are accepted and ignored", async () => {
  const el = await mount({ streak_style: "gauge", show_streak_toggle: true });
  assert.equal(el.shadowRoot!.querySelectorAll(".dot").length, 7);
  assert.equal(el.shadowRoot!.querySelector(".seg button"), null);
});

test("average per week shows an estimated figure and the trend", async () => {
  const t = text(await mount({}));
  assert.match(t, /Average per week ~2\.5 h/);
  assert.match(t, /2\.8 episodes and movies a week/);
  assert.match(t, /▲ 12% vs previous 4 weeks/);
});

test("average per week says '1 episode or movie' for exactly one", async () => {
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}average_per_week`]: { entity_id: "a", state: "0.9", attributes: { items_per_week: 1, change_percent: null, estimated: true } } },
  });
  const t = text(await mount({}, hass));
  assert.match(t, /1 episode or movie a week/);
  assert.doesNotMatch(t, /vs previous/, "no percentage without a fair baseline");
});

test("the catch-up estimate under a day shows hours only", async () => {
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "33", attributes: { show_count: 1, estimated_minutes: 1260, shows: [{ title: "Westworld", remaining: 33, is_anime: false }] } } },
  });
  const t = text(await mount({}, hass));
  assert.match(t, /33 aired episodes waiting, about 21h/);
  assert.doesNotMatch(t, /(^|\s)0 d(\s|$)/);
});

test("average per week falls back to viewings when hours are unknown", async () => {
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}average_per_week`]: { entity_id: "a", state: "unknown", attributes: { items_per_week: 3.5, change_percent: -8, estimated: true } } },
  });
  const t = text(await mount({}, hass));
  assert.match(t, /Average per week 3\.5 a week/);
  assert.match(t, /▼ 8%/);
});

test("last 7 days: one bar per day, today marked, busiest day named, totals in the legend", async () => {
  const el = await mount({});
  const root = el.shadowRoot!;
  assert.equal(root.querySelectorAll(".bars .day").length, 7);
  assert.equal(root.querySelectorAll(".bars .day.today").length, 1);
  assert.equal(root.querySelectorAll(".bars .bar.empty").length, 3, "days with nothing watched get a flat stub");
  const busiest = weekdayName(last7Days[3].date, "en", "long");
  assert.match(text(el), new RegExp(`Busiest day · ${busiest}`));
  assert.match(text(el), /Episodes 8 Movies 3/);
  const tallest = Math.max(...[...root.querySelectorAll<HTMLElement>(".bar")].map((b) => parseInt(b.style.height)));
  assert.equal(tallest, 84, "the busiest day fills the chart");
});

test("last 7 days shows the number of things watched above each bar", async () => {
  const el = await mount({});
  const counts = [...el.shadowRoot!.querySelectorAll(".day")].map((d) => d.querySelector(".day-count")?.textContent?.trim() ?? "");
  assert.deepEqual(counts, ["1", "", "3", "4", "", "3", ""], "episodes plus movies, like the height of the bar; empty days show nothing");
  const day = el.shadowRoot!.querySelectorAll(".day")[3];
  assert.ok(day.querySelector(".slot")!.firstElementChild!.classList.contains("day-count"), "the number sits above the bar");
});

test("the total watch time is months, days and hours by default, written like 8mo 23d 2h", async () => {
  const el = await mount({});
  const hero = el.shadowRoot!.querySelector(".hero-main .big")!;
  const parts = (n: Element) => [...n.querySelectorAll(".part")].map((p) => `${p.querySelector(".num")!.textContent}${p.querySelector(".unit")!.textContent}`);
  assert.deepEqual(parts(hero), ["8mo", "23d", "2h"]);
  assert.ok(hero.classList.contains("short"), "units sit right against the number");
  const finish = el.shadowRoot!.querySelector(".panel.finish .big")!;
  assert.deepEqual(parts(finish), ["26d", "5h"], "still to finish is under a month, so it has no months part");
  assert.ok(finish.classList.contains("short"), "and looks like the total watch time");
});

test("the other duration formats are unchanged and still selectable", async () => {
  const days = await mount({ duration_format: "days_hours" });
  assert.equal(days.shadowRoot!.querySelector(".hero-main .big")!.textContent!.replace(/\s+/g, " ").trim(), "266 days 14 hours");
  assert.ok(!days.shadowRoot!.querySelector(".hero-main .big")!.classList.contains("short"));
  assert.match(text(await mount({ duration_format: "days_hours", watch_time_style: "list" })), /TV shows 206 d 23 h 75%/);
  assert.match(text(await mount({ duration_format: "hours" })), /Total watch time 6,398 hours/);
});

test("the editor offers months, days and hours as a duration format", async () => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  const find = (schema: any[]): any => {
    for (const item of schema) {
      if (item.name === "duration_format") return item;
      if (item.schema) { const hit = find(item.schema); if (hit) return hit; }
    }
  };
  const options = find(editor.shadowRoot.querySelector("ha-form").schema).selector.select.options.map((o: any) => o.value);
  assert.deepEqual(options, ["months", "days_hours", "hours", "auto"]);
  assert.equal(editor.shadowRoot.querySelector("ha-form").data.duration_format, "months", "and it is the default");
});

test("last 7 days: a day with only a movie shows its number too, and a mixed day shows the total", async () => {
  const days = last7Days.map((d) => ({ ...d }));
  days[6] = { ...days[6], episodes: 0, movies: 1 }; // today: one movie, no episodes
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}last_7_days`]: { entity_id: "l", state: "12", attributes: { days, episodes: 8, movies: 4, busiest_day: { date: days[3].date, count: 4 } } } },
  });
  const el = await mount({}, hass);
  const counts = [...el.shadowRoot!.querySelectorAll(".day")].map((d) => d.querySelector(".day-count")?.textContent?.trim() ?? "");
  assert.deepEqual(counts, ["1", "", "3", "4", "", "3", "1"]);
  const today = el.shadowRoot!.querySelectorAll(".day")[6];
  assert.ok(today.querySelector(".seg.movies"), "the movie segment is there");
  assert.equal(today.querySelector(".seg.shows"), null);
  assert.ok(today.querySelector(".slot")!.firstElementChild!.classList.contains("day-count"), "the number sits above the bar");
});

test("average per week: items line sits in the middle and the trend is the last row of the tile", async () => {
  const el = await mount({});
  const tile = el.shadowRoot!.querySelector(".panel.average")!;
  const kids = [...tile.children].map((c) => c.className.split(" ")[0]);
  assert.deepEqual(kids, ["label", "metric", "avg-mid", "trend"]);
  assert.match(tile.querySelector(".avg-mid")!.textContent!, /2\.8 episodes and movies a week/);
  assert.match(tile.querySelector(".trend")!.textContent!, /▲ 12% vs previous 4 weeks/);
});

test("last 7 days with nothing watched says so and names no busiest day", async () => {
  const days = last7Days.map((d) => ({ ...d, episodes: 0, movies: 0 }));
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}last_7_days`]: { entity_id: "l", state: "0", attributes: { days, episodes: 0, movies: 0, busiest_day: null } } },
  });
  const t = text(await mount({}, hass));
  assert.match(t, /Nothing watched in the last 7 days/);
  assert.doesNotMatch(t, /Busiest day/);
});

test("catch-up backlog: headline, estimate and rows, without a ready badge", async () => {
  const el = await mount({});
  const t = text(el);
  assert.match(t, /Catch-up backlog 39 aired episodes waiting, about 1d 5h/);
  assert.doesNotMatch(t, /Ready now/);
  const rows = [...el.shadowRoot!.querySelectorAll(".c-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(rows, ["Westworld 30", "Lupin 9"]);
  assert.equal(el.shadowRoot!.querySelector(".poster"), null);
  const widths = [...el.shadowRoot!.querySelectorAll<HTMLElement>(".c-row .progress > span")].map((s) => s.style.width);
  assert.deepEqual(widths, ["16.7%", "55%"], "bars show how much of the aired episodes is watched, like the Next up bar");
});

test("catch-up backlog when there is nothing waiting", async () => {
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "0", attributes: { show_count: 0, shows: [] } } },
  });
  const t = text(await mount({}, hass));
  assert.match(t, /You're all caught up/);
  assert.doesNotMatch(t, /Ready now/);
});

test("catch-up length limit with show all", async () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ title: `Show ${i}`, year: 2000 + i, is_anime: false, remaining: 10 - i, tmdb_id: i, poster_url: null }));
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "52", attributes: { show_count: 8, shows: many } } },
  });
  const el = await mount({ queue_length: 3 }, hass);
  assert.equal(el.shadowRoot!.querySelectorAll(".c-row").length, 3);
  assert.match(text(el), /Show all 8/);
  await click(el, el.shadowRoot!.querySelector(".catchup .link"));
  assert.equal(el.shadowRoot!.querySelectorAll(".c-row").length, 8);
  assert.match(text(el), /Show less/);
});

test("airing this week: weekday chips, today highlighted, anime colored", async () => {
  const el = await mount({});
  const rows = [...el.shadowRoot!.querySelectorAll(".a-row")];
  assert.equal(rows.length, 2);
  assert.match(rows[0].textContent!, /Today\s+Westworld S1 · E10/);
  assert.match(rows[0].querySelector(".badge.warn")!.textContent!, /Finale/);
  assert.match(rows[0].querySelector(".a-time")!.textContent!, /8:00/, "exact air time, in the user's clock format");
  assert.match(rows[1].querySelector(".badge.accent")!.textContent!, /Premiere/);
  assert.equal(rows[1].querySelector(".a-time"), null, "no time when Refract doesn't know it");
  assert.ok(rows[0].querySelector(".a-day.today"));
  assert.match(rows[1].textContent!, /Frieren S1 · E3/);
  assert.match(rows[1].querySelector<HTMLElement>(".swatch")!.getAttribute("style")!, /--c-anime/);
});

test("airing this week with nothing scheduled", async () => {
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}airing_this_week`]: { entity_id: "a", state: "0", attributes: { episodes: [] } } },
  });
  assert.match(text(await mount({}, hass)), /Nothing airing in the next 7 days/);
});

test("airing length limit", async () => {
  const items = Array.from({ length: 6 }, (_, i) => ({ date: last7Days[6].date, show: `Show ${i}`, season: 1, number: i + 1, is_anime: false }));
  const hass = makeHass({
    states: { ...baseStates, [`sensor.${PREFIX}airing_this_week`]: { entity_id: "a", state: "6", attributes: { episodes: items } } },
  });
  const el = await mount({ airing_length: 2 }, hass);
  assert.equal(el.shadowRoot!.querySelectorAll(".a-row").length, 2);
  await click(el, el.shadowRoot!.querySelector(".airing .link"));
  assert.equal(el.shadowRoot!.querySelectorAll(".a-row").length, 6);
});

function withPosters() {
  const nextKey = `sensor.${PREFIX}next_up`;
  const shows = [
    { title: "Westworld", year: 2016, is_anime: false, remaining: 30, tmdb_id: 63247, poster_url: "https://image.tmdb.org/t/p/w185/ww.jpg" },
    { title: "Lupin", year: 2021, is_anime: false, remaining: 9, tmdb_id: 96677, poster_url: null },
  ];
  return makeHass({
    states: {
      ...baseStates,
      [nextKey]: { ...baseStates[nextKey], attributes: { ...baseStates[nextKey].attributes, poster_url: "https://image.tmdb.org/t/p/w185/ww.jpg" } },
      [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "39", attributes: { show_count: 2, shows } },
    },
  });
}

test("posters: next up gets a poster slot and the backlog gets thumbnails, with an initial as fallback", async () => {
  const el = await mount({}, withPosters());
  const root = el.shadowRoot!;
  const big = root.querySelector(".panel.next .poster.lg");
  assert.ok(big, "poster slot beside next up");
  assert.equal(big!.querySelector("img")!.getAttribute("src"), "https://image.tmdb.org/t/p/w185/ww.jpg");
  const thumbs = [...root.querySelectorAll(".c-row .poster.sm")];
  assert.equal(thumbs.length, 2);
  assert.ok(thumbs[0].querySelector("img"));
  assert.equal(thumbs[1].querySelector("img"), null, "no poster for Lupin");
  assert.equal(thumbs[1].textContent!.trim(), "L", "falls back to the initial");
});

test("posters: a broken image hides itself and reveals the initial", async () => {
  const el = await mount({}, withPosters());
  const img = el.shadowRoot!.querySelector(".panel.next .poster img") as HTMLImageElement;
  img.dispatchEvent(new window.Event("error"));
  assert.equal(img.style.display, "none");
  assert.equal(el.shadowRoot!.querySelector(".panel.next .poster")!.textContent!.trim(), "W");
});

test("posters can be turned off", async () => {
  const el = await mount({ show_posters: false }, withPosters());
  assert.equal(el.shadowRoot!.querySelector(".poster"), null);
});

test("compact layout shows total watch time, still to finish and next up only", async () => {
  const t = text(await mount({ layout: "compact" }));
  assert.match(t, /Total watch time/);
  assert.match(t, /Still to finish/);
  assert.match(t, /Next up/);
  assert.doesNotMatch(t, /Streak|Catch-up|Airing|Last 7 days|Average per week|Library Watched|Watch time TV shows/);
});

test("full layout shows every section and ignores the switches and the order", async () => {
  const t = text(await mount({ layout: "full", show_hero: false, show_airing: false, section_order: ["airing", "hero"] }));
  const order = ["Total watch time", "Time spent TV shows", "Library Watched", "Still to finish", "Streak", "Average per week", "Last 7 days", "Next up", "Catch-up backlog", "Airing this week"];
  const at = order.map((l) => t.indexOf(l));
  assert.ok(at.every((i) => i >= 0), `all sections render: ${at}`);
  assert.deepEqual([...at].sort((x, y) => x - y), at);
});

test("a card from before the custom layout that hides sections keeps working as custom", async () => {
  assert.equal(resolveLayout({ show_airing: false }), "custom");
  assert.equal(resolveLayout({ section_order: ["airing"] }), "custom");
  assert.equal(resolveLayout({ show_queue: false }), "custom");
  assert.equal(resolveLayout({}), "full");
  assert.equal(resolveLayout({ show_posters: false, show_actions: true }), "full");
  assert.equal(resolveLayout({ layout: "full", show_airing: false }), "full");
  assert.doesNotMatch(text(await mount({ show_airing: false })), /Airing this week/);
});

test("section toggles hide sections", async () => {
  const t = text(
    await mount({ ...BARS, show_hero: false, show_catchup: false, show_next_up: false, show_airing: false, show_last_7_days: false, show_average: false, show_streak: false }),
  );
  assert.doesNotMatch(t, /Total watch time|Catch-up|Next up|Airing|Last 7 days|Average per week|Streak/);
  assert.match(t, /Watched · 803/);
});

test("show_queue still hides the catch-up backlog, and show_catchup wins when both are set", async () => {
  assert.doesNotMatch(text(await mount({ show_queue: false })), /Catch-up backlog/);
  assert.match(text(await mount({ show_queue: false, show_catchup: true })), /Catch-up backlog/);
});

test("mark watched is off by default", async () => {
  const hass = makeHass({ services: { refract: { mark_episode_watched: {} } } });
  const el = await mount({}, hass);
  assert.equal(el.shadowRoot!.querySelector(".action"), null);
});

test("mark watched stays hidden when the action doesn't exist", async () => {
  const el = await mount({ show_actions: true }, makeHass({ services: {} }));
  assert.equal(el.shadowRoot!.querySelector(".action"), null);
});

test("mark watched asks for confirmation, then calls the action, and nothing else", async () => {
  const calls: any[] = [];
  const hass = makeHass({
    services: { refract: { mark_episode_watched: {} } },
    callService: async (...args: any[]) => void calls.push(args),
  });
  const el = await mount({ show_actions: true }, hass);
  const button = () => el.shadowRoot!.querySelector(".action");
  assert.match(button()!.textContent!, /Mark watched/);
  await click(el, button());
  assert.match(button()!.textContent!, /Mark watched\?/);
  assert.equal(calls.length, 0, "first tap only asks");
  await click(el, button());
  await new Promise((r) => setTimeout(r, 20));
  await el.updateComplete;
  assert.deepEqual(calls[0], ["refract", "mark_episode_watched", { season: 1, number: 7, tmdb_id: 63247 }]);
  // the action refreshes the integration itself: an extra update_entity would start a second full read
  assert.equal(calls.length, 1, JSON.stringify(calls));
  assert.match(button()!.textContent!, /Marked/);
});

test("mark watched without confirmation fires on the first tap", async () => {
  const calls: any[] = [];
  const hass = makeHass({ services: { refract: { mark_episode_watched: {} } }, callService: async (...a: any[]) => void calls.push(a) });
  const el = await mount({ show_actions: true, confirm_actions: false, config_entry_id: "abc123" }, hass);
  await click(el, el.shadowRoot!.querySelector(".action"));
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(calls[0][2], { season: 1, number: 7, tmdb_id: 63247, config_entry_id: "abc123" });
});

test("a failing action shows an error state", async () => {
  const hass = makeHer();
  function makeHer() {
    return makeHass({
      services: { refract: { mark_episode_watched: {} } },
      callService: async () => {
        throw new Error("Rate limited");
      },
    });
  }
  const el = await mount({ show_actions: true, confirm_actions: false }, hass);
  await click(el, el.shadowRoot!.querySelector(".action"));
  await new Promise((r) => setTimeout(r, 20));
  await el.updateComplete;
  const button = el.shadowRoot!.querySelector(".action")!;
  assert.equal(button.getAttribute("data-state"), "error");
  assert.equal(button.getAttribute("title"), "Rate limited");
});

const WS = { services: { refract: { mark_episode_watched: {} } } };
const nextTile = (el: Card) => (el.shadowRoot!.querySelector(".panel.next")?.textContent ?? "").replace(/\s+/g, " ").trim();
const rowFor = (el: Card, title: string) =>
  [...el.shadowRoot!.querySelectorAll(".c-row")].find((r) => r.querySelector(".c-name")?.textContent === title) as HTMLElement | undefined;

test("clicking a backlog show puts it in Next up and marks its episode", async () => {
  const calls: any[] = [];
  const el = await mount({ show_actions: true, confirm_actions: false }, makeHass({ ...WS, callService: async (...a: any[]) => void calls.push(a) }));
  assert.match(nextTile(el), /Westworld/);
  assert.equal(rowFor(el, "Westworld")!.getAttribute("role"), null, "the show already in Next up isn't pickable");

  await click(el, rowFor(el, "Lupin")!);
  assert.match(nextTile(el), /Lupin 2021 S3 E1 · Chapter 1/);
  assert.match(nextTile(el), /11 of 20 aired episodes/);
  assert.doesNotMatch(nextTile(el), /Back to up next/, "no extra link in the tile");
  assert.equal(el.shadowRoot!.querySelector(".next .link"), null);
  assert.equal(rowFor(el, "Lupin")!.getAttribute("aria-pressed"), "true");

  await click(el, el.shadowRoot!.querySelector(".action"));
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(calls[0], ["refract", "mark_episode_watched", { season: 3, number: 1, tmdb_id: 96677 }]);
});

test("the picked show stays in Next up and moves on to its next episode after marking", async () => {
  const el = await mount({ show_actions: true, confirm_actions: false }, makeHass(WS));
  await click(el, rowFor(el, "Lupin")!);
  const lupinAfter = { ...catchUpShows[1], remaining: 8, next_episode: { ...catchUpShows[1].next_episode, number: 2, name: "Chapter 2", is_season_premiere: false } };
  const states = {
    ...baseStates,
    [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "38", attributes: { show_count: 2, shows: [catchUpShows[0], lupinAfter] } },
  };
  el.hass = makeHass({ ...WS, states });
  await el.updateComplete;
  assert.match(nextTile(el), /Lupin 2021 S3 E2 · Chapter 2/);
});

test("tapping the original show's row, the picked row again, or finishing the show returns to the default", async () => {
  const el = await mount({ show_actions: true });
  assert.equal(rowFor(el, "Westworld")!.getAttribute("role"), null, "not tappable while it is the one shown");
  await click(el, rowFor(el, "Lupin")!);
  assert.equal(rowFor(el, "Westworld")!.getAttribute("role"), "button", "tappable once another show took over");
  await click(el, rowFor(el, "Westworld")!);
  assert.match(nextTile(el), /Westworld/);
  assert.equal(rowFor(el, "Westworld")!.getAttribute("role"), null, "back to the default, so it is not tappable again");
  assert.equal(rowFor(el, "Lupin")!.getAttribute("aria-pressed"), "false");

  await click(el, rowFor(el, "Lupin")!);
  await click(el, rowFor(el, "Lupin")!);
  assert.match(nextTile(el), /Westworld/);

  await click(el, rowFor(el, "Lupin")!);
  const states = {
    ...baseStates,
    [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "30", attributes: { show_count: 1, shows: [catchUpShows[0]] } },
  };
  el.hass = makeHass({ states });
  await el.updateComplete;
  assert.match(nextTile(el), /Westworld/, "a show with nothing left falls back to the default");
  el.hass = makeHass();
  await el.updateComplete;
  assert.match(nextTile(el), /Westworld/, "and doesn't jump back if it returns later");
});

test("switching shows cancels a pending confirmation", async () => {
  const calls: any[] = [];
  const el = await mount({ show_actions: true }, makeHass({ ...WS, callService: async (...a: any[]) => void calls.push(a) }));
  await click(el, el.shadowRoot!.querySelector(".action")); // Westworld asks "Mark watched?"
  assert.match(el.shadowRoot!.querySelector(".action")!.textContent!, /Mark watched\?/);
  await click(el, rowFor(el, "Lupin")!);
  assert.match(nextTile(el), /Lupin/);
  assert.doesNotMatch(el.shadowRoot!.querySelector(".action")!.textContent!, /Mark watched\?/, "starts over for the new show");
  assert.equal(calls.length, 0);
});

test("backlog rows can be picked with the keyboard", async () => {
  const el = await mount({ show_actions: true });
  const row = rowFor(el, "Lupin")!;
  assert.equal(row.getAttribute("tabindex"), "0");
  row.dispatchEvent(new (dom.window as any).KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await el.updateComplete;
  assert.match(nextTile(el), /Lupin/);
});

test("backlog rows aren't pickable when Next up is hidden or the episode is unknown", async () => {
  const hidden = await mount({ show_next_up: false });
  assert.equal(hidden.shadowRoot!.querySelectorAll(".c-row.pickable").length, 0);

  const bare = catchUpShows.map(({ next_episode, aired_episodes, ...rest }) => rest);
  const states = {
    ...baseStates,
    [`sensor.${PREFIX}shows_waiting`]: { entity_id: "w", state: "1", attributes: { items: [] } },
    [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "39", attributes: { show_count: 2, shows: bare } },
  };
  const el = await mount({}, makeHass({ states }));
  assert.equal(el.shadowRoot!.querySelectorAll(".c-row.pickable").length, 0, "no episode to mark, nothing to pick");
});

test("older integrations: the next episode comes from the shows waiting sensor", async () => {
  const bare = catchUpShows.map(({ next_episode, aired_episodes, ...rest }) => rest);
  const states = {
    ...baseStates,
    [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "39", attributes: { show_count: 2, shows: bare } },
  };
  const el = await mount({}, makeHass({ states }));
  await click(el, rowFor(el, "Lupin")!);
  assert.match(nextTile(el), /Lupin 2021 S3 E1 · Chapter 1/);
});

test("a pending confirmation doesn't carry over when the episode changes underneath it", async () => {
  const calls: any[] = [];
  const el = await mount({ show_actions: true }, makeHass({ ...WS, callService: async (...a: any[]) => void calls.push(a) }));
  await click(el, el.shadowRoot!.querySelector(".action")); // confirm for Westworld S1 E7
  const moved = { ...westworld, next_episode: { ...westworld.next_episode, number: 8 } };
  el.hass = makeHass({ ...WS, callService: async (...a: any[]) => void calls.push(a), states: { ...baseStates, [`sensor.${PREFIX}next_up`]: { entity_id: "n", state: "Westworld", attributes: moved } } });
  await el.updateComplete;
  await click(el, el.shadowRoot!.querySelector(".action"));
  assert.equal(calls.filter((c) => c[1] === "mark_episode_watched").length, 0, "asks again for the new episode");
});

test("friendly messages for missing config or unknown entities", async () => {
  const el = document.createElement("refract-stats-card") as Card;
  el.setConfig({ type: "custom:refract-stats-card" });
  el.hass = makeHass();
  document.body.appendChild(el);
  await el.updateComplete;
  assert.match(text(el), /Choose a Refract entity/);

  const missing = await mount({ entity: "sensor.nope_next_up" });
  assert.match(text(missing), /Couldn't find any Refract entities for sensor\.nope_next_up/);
});

test("custom colors become CSS variables", async () => {
  const el = await mount({ color_movies: "#ff0000", color_accent: "#00ff00" });
  const style = el.shadowRoot!.querySelector("ha-card")!.getAttribute("style")!;
  assert.match(style, /--refract-color-movies:\s*#ff0000/);
  assert.match(style, /--refract-color-accent:\s*#00ff00/);
});

test("re-renders only when a Refract entity changes", async () => {
  const hass = makeHass();
  const el = await mount(BARS, hass);
  let renders = 0;
  const original = (el as any).render.bind(el);
  (el as any).render = () => (renders++, original());

  el.hass = { ...hass, states: { ...hass.states, "light.kitchen": { entity_id: "light.kitchen", state: "on", attributes: {} } } };
  await el.updateComplete;
  assert.equal(renders, 0, "unrelated entity change is ignored");

  el.hass = { ...hass, states: { ...hass.states, [`sensor.${PREFIX}completed`]: { entity_id: "c", state: "804", attributes: {} } } };
  await el.updateComplete;
  assert.equal(renders, 1);
  assert.match(text(el), /Watched · 804/);
});

test("stub config picks the Refract next up sensor", () => {
  const hass = makeHass();
  assert.deepEqual(RefractStatsCard.getStubConfig(hass), { entity: ENTITY });
});

test("editor emits a clean config without defaults", async () => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  const form = editor.shadowRoot.querySelector("ha-form");
  assert.ok(form, "ha-form rendered");
  assert.equal(form.data.layout, "full", "defaults are shown in the form");

  let emitted: any;
  editor.addEventListener("config-changed", (e: CustomEvent) => (emitted = e.detail.config));
  form.dispatchEvent(
    new CustomEvent("value-changed", { detail: { value: { ...form.data, layout: "compact", show_actions: true, color_movies: "" } } }),
  );
  assert.deepEqual(emitted, { type: "custom:refract-stats-card", entity: ENTITY, layout: "compact", show_actions: true });
  await editor.updateComplete;
  assert.ok(editor.shadowRoot.querySelector("ha-alert"), "warns when the action is unavailable");
});

test("editor reorders sections with the arrows and keeps the YAML clean", async () => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, layout: "custom" });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  const rows = () => [...editor.shadowRoot.querySelectorAll(".order-row")] as HTMLElement[];
  assert.equal(rows().length, 15);
  assert.match(rows()[0].textContent!, /Watch time summary/);
  assert.equal(editor.shadowRoot.querySelector(".order-reset"), null, "no reset button on the default order");

  const emitted: any[] = [];
  editor.addEventListener("config-changed", (e: CustomEvent) => emitted.push(e.detail.config));
  (rows()[1].querySelectorAll("ha-icon-button")[0] as HTMLElement).click(); // move "Watch time split" up
  await editor.updateComplete;
  assert.deepEqual(emitted[0].section_order.slice(0, 3), ["watch_time", "hero", "library"]);
  assert.equal(emitted[0].entity, ENTITY);
  assert.match(rows()[0].textContent!, /Time spent/);

  // other edits keep the order
  const form = editor.shadowRoot.querySelector("ha-form");
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, queue_length: 7 } } }));
  assert.deepEqual(emitted[1].section_order.slice(0, 2), ["watch_time", "hero"]);

  // moving it back to the default removes the option
  (rows()[0].querySelectorAll("ha-icon-button")[1] as HTMLElement).click();
  await editor.updateComplete;
  assert.equal(emitted[2].section_order, undefined);
  assert.equal(emitted[2].layout, "custom");
});

const editorFor = async (config: Record<string, unknown>) => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, ...config });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  const names: string[] = [];
  const walk = (schema: any[]) => schema.forEach((f) => (f.schema ? walk(f.schema) : names.push(f.name)));
  walk(editor.shadowRoot.querySelector("ha-form").schema);
  return { editor, names, panel: editor.shadowRoot.querySelector("ha-expansion-panel") };
};

test("the sections and their order only show up in the editor for the custom layout", async () => {
  for (const layout of [undefined, "full", "compact"]) {
    const { names, panel } = await editorFor(layout ? { layout } : {});
    assert.ok(!names.includes("show_hero") && !names.includes("show_airing"), `no section switches for ${layout}`);
    assert.equal(panel, null, `no section order for ${layout}`);
    assert.ok(names.includes("show_posters") && names.includes("fun_stat") && names.includes("layout"), "other settings stay");
  }
  const { editor, names, panel } = await editorFor({ layout: "custom" });
  assert.ok(names.includes("show_hero") && names.includes("show_airing"));
  assert.match(panel.getAttribute("header"), /Section order/);
  // section order sits directly under Sections, before posters and the other settings
  const wrap = editor.shadowRoot.querySelector(".wrap");
  const kids = [...wrap.children].map((c: any) => c.tagName.toLowerCase());
  assert.deepEqual(kids.slice(0, 3), ["ha-form", "ha-expansion-panel", "ha-form"]);
  const first = wrap.children[0].schema.map((f: any) => f.title ?? f.name);
  assert.equal(first[first.length - 1], "Sections");
  assert.equal(wrap.children[2].schema[0].name, "show_posters");
});

test("the layout list offers Full, Compact and Custom, and switching shows the section settings", async () => {
  const { editor } = await editorFor({});
  const grid = editor.shadowRoot.querySelector("ha-form").schema.find((f: any) => f.type === "grid");
  assert.deepEqual(grid.schema[0].selector.select.options.map((o: any) => o.value), ["full", "compact", "custom"]);
  const form = editor.shadowRoot.querySelector("ha-form");
  let emitted: any;
  editor.addEventListener("config-changed", (e: CustomEvent) => (emitted = e.detail.config));
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, layout: "custom" } } }));
  assert.equal(emitted.layout, "custom");
  await editor.updateComplete;
  assert.ok(editor.shadowRoot.querySelector("ha-expansion-panel"), "section order appears");
});

test("an old card with hidden sections opens as custom, and choosing Full sticks", async () => {
  const { editor } = await editorFor({ show_airing: false });
  const form = editor.shadowRoot.querySelector("ha-form");
  assert.equal(form.data.layout, "custom");
  let emitted: any;
  editor.addEventListener("config-changed", (e: CustomEvent) => (emitted = e.detail.config));
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, layout: "full" } } }));
  assert.equal(emitted.layout, "full", "written down so it isn't read as custom again");
  assert.equal(resolveLayout(emitted), "full");
});

test("editor shows the legacy show_queue value on the catch-up switch", async () => {
  const editor = document.createElement("refract-stats-card-editor") as any;
  editor.setConfig({ type: "custom:refract-stats-card", entity: ENTITY, show_queue: false });
  editor.hass = makeHass();
  document.body.appendChild(editor);
  await editor.updateComplete;
  assert.equal(editor.shadowRoot.querySelector("ha-form").data.show_catchup, false);
});

test("loading the bundle twice doesn't throw and keeps the first registration", async () => {
  const { defineOnce } = await import("../src/define");
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (m: string) => void warnings.push(String(m));
  try {
    const first = customElements.get("refract-stats-card");
    class Impostor extends (dom.window as any).HTMLElement {}
    assert.doesNotThrow(() => defineOnce("refract-stats-card")(Impostor as unknown as CustomElementConstructor));
    assert.equal(customElements.get("refract-stats-card"), first, "first registration wins");
    assert.match(warnings[0], /already registered/);
  } finally {
    console.warn = originalWarn;
  }
});

test("a registry that misses an existing name and then throws doesn't break the page", async () => {
  // Home Assistant's scoped registry: `get` says the name is free, `define` says it's taken
  const { defineOnce } = await import("../src/define");
  const registry = customElements as any;
  const realGet = registry.get, realDefine = registry.define;
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (m: string) => void warnings.push(String(m));
  registry.get = () => undefined;
  registry.define = () => {
    throw new (dom.window as any).DOMException('the name "refract-stats-card" has already been used', "NotSupportedError");
  };
  try {
    class Second extends (dom.window as any).HTMLElement {}
    assert.doesNotThrow(() => defineOnce("refract-stats-card")(Second as unknown as CustomElementConstructor));
    assert.match(warnings[0], /could not be registered \(NotSupportedError: the name "refract-stats-card" has already been used\)/);
  } finally {
    registry.get = realGet;
    registry.define = realDefine;
    console.warn = originalWarn;
  }
});

// ------------------------------------------------------------ most watched

const without = (key: string) => {
  const { [`sensor.${PREFIX}${key}`]: _gone, ...rest } = baseStates;
  return makeHass({ states: rest });
};

test("most watched shows the leader of each ranking with photos, flag and decade", async () => {
  const el = await mount({});
  const panel = el.shadowRoot!.querySelector(".panel.picks")!;
  assert.ok(panel, "the section is there");
  const tiles = [...panel.querySelectorAll(".pick-text")].map((x) => x.textContent!.replace(/\s+/g, " ").trim());
  assert.deepEqual(tiles, [
    "Actor Bryan Cranston 4 titles · 121 h",
    "Director Vince Gilligan 2 titles · 98 h",
    "Writer Jonathan Nolan 1 title · 61 h",
    "Decade 2010s 312 titles · 1,450 h",
    "Genre Drama 401 titles · 2,800 h",
    "Country United States 640 titles · 3,900 h",
  ]);
  const imgs = [...panel.querySelectorAll("img")].map((i) => i.getAttribute("src"));
  assert.deepEqual(imgs, ["https://image.tmdb.org/t/p/w185/bryan.jpg", "https://image.tmdb.org/t/p/w185/vince.jpg"]);
  assert.equal(panel.querySelector(".initials")!.textContent, "JN", "no photo: the initials");
  assert.equal(panel.querySelector(".flag")!.textContent, "\u{1F1FA}\u{1F1F8}");
  assert.match(panel.querySelector(".picks-foot")!.textContent!.replace(/\s+/g, " "), /Based on 812 of 896 titles · TMDB/);
  assert.equal(panel.querySelector(".picks-foot a")!.getAttribute("href"), "https://www.themoviedb.org");
});

test("only the custom layout chooses and orders the most watched tiles", async () => {
  const labelsOf = async (config: Record<string, unknown>) =>
    [...(await mount(config)).shadowRoot!.querySelectorAll(".panel.picks .pick-label")].map((x) => x.textContent);
  const items = ["country", "actor", "bogus", "actor"];
  assert.deepEqual(await labelsOf({ layout: "custom", top_picks_items: items }), ["Country", "Actor"]);
  const all = ["Actor", "Director", "Writer", "Decade", "Genre", "Country"];
  assert.deepEqual(await labelsOf({ layout: "full", top_picks_items: items }), all, "full shows all six");
  assert.deepEqual(await labelsOf({ layout: "compact", top_picks_items: items }), [], "compact hides the section");
  assert.deepEqual(await labelsOf({}), all);
  // a card that picked tiles before this only applied to custom is read as custom
  assert.deepEqual(await labelsOf({ top_picks_items: ["genre"] }), ["Genre"]);
});

test("most watched is left out without the sensor, without data and in compact", async () => {
  const noSensor = await mount({}, without("top_picks"));
  assert.equal(noSensor.shadowRoot!.querySelector(".panel.picks"), null);
  assert.equal((await mount({ layout: "compact" })).shadowRoot!.querySelector(".panel.picks"), null);
  assert.equal((await mount({ layout: "custom", show_top_picks: false })).shadowRoot!.querySelector(".panel.picks"), null);
  assert.ok((await mount({ layout: "custom" })).shadowRoot!.querySelector(".panel.picks"));
});

test("most watched says it is still building while TMDB details are collected", async () => {
  const building = (attributes: Record<string, unknown>, state = "0") =>
    makeHass({ states: { ...baseStates, [`sensor.${PREFIX}top_picks`]: { entity_id: "p", state, attributes } } });
  const el = await mount({}, building({ total: 896, pending: 896 }));
  const panel = el.shadowRoot!.querySelector(".panel.picks")!;
  assert.match(panel.textContent!, /Still building/);
  assert.match(panel.textContent!, /Collecting details from TMDB/);
  assert.equal(panel.querySelector(".pick"), null);
  const partial = await mount({}, building({ total: 896, pending: 84, actor: [{ name: "A B", hours: 5, titles: 1 }] }, "812"));
  assert.match(partial.shadowRoot!.querySelector(".panel.picks")!.textContent!, /Still building/);
  assert.ok(partial.shadowRoot!.querySelector(".panel.picks .pick"));
  const done = await mount({}, building({ total: 0, pending: 0 }));
  assert.match(done.shadowRoot!.querySelector(".panel.picks")!.textContent!, /Nothing to show yet/);
});

test("the editor offers the most watched switch and tiles only for the custom layout", async () => {
  for (const layout of [undefined, "full", "compact"]) {
    const { names } = await editorFor(layout ? { layout } : {});
    assert.ok(!names.includes("top_picks_items") && !names.includes("show_top_picks"), `nothing for ${layout}`);
  }
  const custom = await editorFor({ layout: "custom" });
  assert.ok(custom.names.includes("show_top_picks") && custom.names.includes("top_picks_items"));
  const { editor } = custom;
  const form = editor.shadowRoot.querySelector("ha-form");
  let emitted: any;
  editor.addEventListener("config-changed", (e: CustomEvent) => (emitted = e.detail.config));
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, top_picks_items: ["actor", "genre"] } } }));
  assert.deepEqual(emitted.top_picks_items, ["actor", "genre"]);
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, top_picks_items: ["actor", "director", "writer", "decade", "genre", "country"] } } }));
  assert.equal(emitted.top_picks_items, undefined, "the default list is not written to the YAML");
});

test("a most watched tile with runners-up opens to show places 2 and 3", async () => {
  const el = await mount({});
  const root = el.shadowRoot!;
  assert.equal(root.querySelectorAll("button.pick").length, 1, "only the actor ranking has runners-up in the fixture");
  const button = root.querySelector("button.pick") as HTMLButtonElement;
  assert.equal(button.getAttribute("aria-expanded"), "false");
  assert.equal(root.querySelector(".pick-runners"), null);
  button.click();
  await el.updateComplete;
  assert.equal(root.querySelector("button.pick")!.getAttribute("aria-expanded"), "true");
  const rows = [...root.querySelectorAll(".pick-runners li")].map((li) => li.textContent!.replace(/\s+/g, " ").trim());
  // Aaron Paul has a photo; Dean Norris has none, so his initials show
  assert.deepEqual(rows, ["2 Aaron Paul 3 titles · 110 h", "3 DN Dean Norris 1 title · 60 h"]);
  button.click();
  await el.updateComplete;
  assert.equal(root.querySelector(".pick-runners"), null, "closes again");
});

test("most watched shows how far TMDB is, and drops the bar when done", async () => {
  const state = (attributes: Record<string, unknown>) =>
    makeHass({ states: { ...baseStates, [`sensor.${PREFIX}top_picks`]: { entity_id: "p", state: "812", attributes } } });
  const building = (await mount({}, state({ total: 896, pending: 84, actor: [{ name: "A B", hours: 5, titles: 1 }] }))).shadowRoot!;
  const bar = building.querySelector(".picks-progress")!;
  assert.equal(bar.getAttribute("role"), "progressbar");
  assert.equal(bar.getAttribute("aria-valuenow"), "91");
  assert.match((bar.firstElementChild as HTMLElement).getAttribute("style")!, /width:\s*91%/);
  assert.match(building.querySelector(".picks-foot")!.textContent!.replace(/\s+/g, " "), /Collecting details from TMDB · 812 of 896 titles · TMDB/);
  const done = (await mount({})).shadowRoot!;
  assert.equal(done.querySelector(".picks-progress"), null);
  assert.match(done.querySelector(".picks-foot")!.textContent!, /Based on 812 of 896 titles/);
});

test("the flag font is added to the page once, only for the flag characters", async () => {
  document.getElementById("refract-flag-font")?.remove();
  await mount({});
  await mount({});
  const styles = document.querySelectorAll("style#refract-flag-font");
  assert.equal(styles.length, 1);
  const css = styles[0].textContent!;
  assert.match(css, /font-family:"Twemoji Country Flags"/);
  assert.match(css, /unicode-range:U\+1F1E6-1F1FF/);
  // its own file next to the card (fetched only when a flag is drawn), with the version against old caches
  assert.match(css, /src:url\([^)]*\/flags\.woff2\?v=test\) format\("woff2"\)/);
  document.getElementById("refract-flag-font")!.remove();
  await mount({ layout: "custom", top_picks_items: ["actor"] });
  assert.equal(document.getElementById("refract-flag-font"), null, "not loaded when there is no country tile");
});

// ------------------------------------------------------------ languages

const inLanguage = (language: string) => makeHass({ locale: { language, time_zone: "server" } as any, language } as any);

test("the card shows in the language of Home Assistant", async () => {
  const de = text(await mount({}, inLanguage("de")));
  assert.match(de, /Gesamte Wiedergabezeit/);
  assert.match(de, /Letzte 7 Tage/);
  assert.match(de, /Am häufigsten gesehen/);
  assert.match(de, /Nachholbedarf/);
  assert.doesNotMatch(de, /Total watch time|Last 7 days|Most watched/);
  const fr = text(await mount({}, inLanguage("fr")));
  assert.match(fr, /Temps de visionnage total/);
  assert.match(fr, /Basé sur 812 titres sur 896/);
  assert.match(text(await mount({}, inLanguage("en"))), /Total watch time/);
  assert.match(text(await mount({}, inLanguage("xx"))), /Total watch time/, "an unknown language shows English");
});

test("units, counts and the fun stat follow the plural rules of the language", async () => {
  const pl = text(await mount({ duration_format: "days_hours" }, inLanguage("pl")));
  assert.match(pl, /266 dni 14 godzin/, "266 days 14 hours");
  assert.match(pl, /Łączny czas oglądania/);
  assert.match(pl, /26 dni 5 godzin/, "still to finish: 26 days, 5 hours");
  assert.match(pl, /Pokaż miejsca|Najczęściej oglądane/);
  assert.match(text(await mount({ duration_format: "days_hours" }, inLanguage("en"))), /266 days 14 hours/);
  assert.match(text(await mount({}, inLanguage("pl"))), /8 mies\. 23 d 2 h/, "the default format, with the Polish abbreviation for months");
});

// ------------------------------------------------------------ monthly wrap

const wrapRoot = async (config: Record<string, unknown> = {}, hass?: any) => {
  const el = await mount({ wrap_style: "tabs", ...config }, hass);
  return { el, root: el.shadowRoot! };
};
const press = async (el: any, selector: string, index = 0) => {
  ((el.shadowRoot as ShadowRoot).querySelectorAll(selector)[index] as HTMLElement).click();
  await el.updateComplete;
};
const tile = (x: Element) => `${x.children[0].textContent!.trim()} ${x.children[1].textContent!.trim()}`.replace(/\s+/g, " ");
const compact = (node: Element | null) => node!.textContent!.replace(/\s+/g, " ").trim();

test("monthly wrap opens on the newest completed month with its overview", async () => {
  const { root } = await wrapRoot();
  const panel = root.querySelector(".panel.wrap")!;
  assert.ok(panel, "the section is there in the full layout");
  assert.equal(panel.querySelector(".wrap-month")!.textContent, "October 2026");
  assert.match(compact(panel), /27 items watched/);
  assert.equal(panel.querySelector(".wrap-hours")!.textContent, "26", "1560 minutes");
  const tiles = [...panel.querySelectorAll(".wrap-tiles .tile")].map(tile);
  assert.deepEqual(tiles, ["25 Episodes", "2 Movies", "4 Shows", "0 Anime"]);
  assert.match(compact(panel.querySelector(".badge")), /\u221218% vs September 2026/, "less than the month before");
  const tabs = [...panel.querySelectorAll(".wrap-tab")].map((x) => x.textContent!.trim());
  assert.deepEqual(tabs, ["Overview", "Tastes", "Patterns", "Moments"]);
  assert.equal(panel.querySelector(".wrap-tab.active")!.textContent!.trim(), "Overview");
});

test("monthly wrap moves between months with the arrows", async () => {
  const { el, root } = await wrapRoot();
  const arrows = () => [...root.querySelectorAll(".wrap-arrow")] as HTMLButtonElement[];
  assert.deepEqual(arrows().map((b) => b.disabled), [false, true], "newest month: no newer one");
  await press(el, ".wrap-arrow", 0);
  assert.equal(root.querySelector(".wrap-month")!.textContent, "September 2026");
  assert.match(compact(root.querySelector(".panel.wrap")), /32 items watched/);
  assert.deepEqual(arrows().map((b) => b.disabled), [true, false], "oldest month: no older one");
  assert.equal(root.querySelector(".panel.wrap .badge"), null, "no month before September in the list");
  await press(el, ".wrap-arrow", 1);
  assert.equal(root.querySelector(".wrap-month")!.textContent, "October 2026");
});

test("monthly wrap tastes: split, top genres and discovery", async () => {
  const { el, root } = await wrapRoot();
  await press(el, ".wrap-tab", 1);
  const panel = root.querySelector(".panel.wrap")!;
  assert.equal(panel.querySelector(".wrap-tab.active")!.textContent!.trim(), "Tastes");
  const legend = compact(panel.querySelector(".legend-row"));
  assert.match(legend, /Shows · 67%/);
  assert.match(legend, /Movies · 33%/);
  assert.doesNotMatch(legend, /Anime/, "no anime this month");
  const split = panel.querySelector(".wrap-split")!;
  assert.match(split.getAttribute("style")!, /^background:linear-gradient\(to right,/, "the split is one blended bar like the others");
  assert.equal(barColors(split).length, 2);
  const genres = [...panel.querySelectorAll(".wrap-genre")].map((g) => compact(g));
  assert.deepEqual(genres, ["Action 2", "Adventure 2", "Crime 2", "Drama 2", "Science Fiction 1"]);
  const bars = [...panel.querySelectorAll(".wrap-genre-bar > span")].map((b) => (b as HTMLElement).style.width);
  assert.deepEqual(bars, ["100%", "100%", "100%", "100%", "50%"]);
  const discovery = [...panel.querySelectorAll(".wrap-tiles.two .tile")].map(tile);
  assert.deepEqual(discovery, ["100% First watch · 27 new", "0% Rewatch · 0 revisited"]);
});

test("monthly wrap patterns: per day, daily activity, weekends and streak", async () => {
  const { el, root } = await wrapRoot();
  await press(el, ".wrap-tab", 2);
  const panel = root.querySelector(".panel.wrap")!;
  const tiles = [...panel.querySelectorAll(".wrap-tiles .tile")].map(tile);
  assert.deepEqual(tiles, ["0.9 Items / day", "0.8 Hours / day", "25% On weekends", "6 days Best streak", "17 of 31 Active days"]);
  const bars = panel.querySelectorAll(".wrap-day");
  assert.equal(bars.length, 31, "one bar per day of October");
  assert.equal(panel.querySelectorAll(".wrap-day.peak").length, 1, "the busiest day stands out");
  assert.ok(bars[30].classList.contains("peak"));
  assert.ok(bars[0].classList.contains("empty"));
  assert.equal(bars[30].getAttribute("title"), "Oct 31: 3");
  assert.match(compact(panel.querySelector(".picks-foot")), /Busiest day: Oct 31 · 3 items/);
});

test("monthly wrap moments: most watched titles and firsts", async () => {
  const { el, root } = await wrapRoot();
  await press(el, ".wrap-tab", 3);
  const panel = root.querySelector(".panel.wrap")!;
  const rows = [...panel.querySelectorAll(".wrap-top-row")].map((r) => compact(r));
  assert.deepEqual(rows.slice(0, 3), ["The Gentlemen 8 episodes", "Monster: The Lizzie Borden Story 5 episodes", "Blades of the Guardians Movie"]);
  assert.equal(panel.querySelectorAll(".wrap-top-row img").length, 1, "one poster, the others a placeholder");
  assert.equal(panel.querySelectorAll(".wrap-noposter").length, 2);
  assert.equal(rows[3], "\u{1F1E8}\u{1F1F3} First title from China Blades of the Guardians");
  assert.ok(document.getElementById("refract-flag-font"), "the flag font is there for the flag");
});

test("monthly wrap handles no firsts yet, no firsts at all, estimated hours and an empty list", async () => {
  const withMonths = (months: unknown[], extra: Record<string, unknown> = {}) =>
    makeHass({ states: { ...baseStates, [`sensor.${PREFIX}monthly_wrap`]: { entity_id: "w", state: "1", attributes: { months, ...extra } } } });
  const month = (extra: Record<string, unknown>) => ({
    month: "2026-10", items: 3, episodes: 3, movies: 0, titles: 1, show_titles: 1, anime_titles: 0, movie_titles: 0,
    minutes: 90, estimated: true, days: new Array(31).fill(0).map((_, i) => (i === 3 ? 3 : 0)), active_days: 1,
    weekend_share: 0, best_streak: 1, busiest: { day: "2026-10-04", count: 3 }, first_watch: 3, rewatch: 0, top: [], genres: [], ...extra,
  });
  const waiting = await wrapRoot({}, withMonths([month({})]));
  assert.match(compact(waiting.root.querySelector(".wrap-hero")), /^1\.5 Hours/, "estimated hours are a plain number, the note below says they are estimated");
  assert.doesNotMatch(compact(waiting.root.querySelector(".wrap-hero")), /~/, "no tilde");
  assert.match(compact(waiting.root.querySelector(".panel.wrap")), /Hours are estimated from average runtimes/);
  await press(waiting.el, ".wrap-tab", 3);
  assert.match(compact(waiting.root.querySelector(".panel.wrap")), /Still collecting details from TMDB/, "firsts undefined: not ready");
  await press(waiting.el, ".wrap-tab", 1);
  assert.match(compact(waiting.root.querySelector(".panel.wrap")), /Genres appear once TMDB details are available/);
  const none = await wrapRoot({}, withMonths([month({ firsts: [] })]));
  await press(none.el, ".wrap-tab", 3);
  assert.match(compact(none.root.querySelector(".panel.wrap")), /No new countries this month/);
  const empty = await wrapRoot({}, withMonths([]));
  assert.match(compact(empty.root.querySelector(".panel.wrap")), /No completed month with watches yet/);
});

test("monthly wrap shows play time on the overview and the longest binge on the moments page", async () => {
  const month = {
    month: "2026-10", items: 3, episodes: 3, movies: 0, titles: 1, show_titles: 1, anime_titles: 0, movie_titles: 0,
    minutes: 120, estimated: false, days: new Array(31).fill(0).map((_, i) => (i === 3 ? 3 : 0)), active_days: 1,
    weekend_share: 0, best_streak: 1, busiest: { day: "2026-10-04", count: 3 }, first_watch: 3, rewatch: 0, top: [], genres: [], firsts: [],
    games: { minutes: 210, sessions: 3, games: 2, top: [{ title: "Elden Ring", minutes: 180 }, { title: "Hades II", minutes: 30 }] },
    binge: { title: "Lupin", anime: false, count: 3, day: "2026-10-04" },
  };
  const hass = makeHass({ states: { ...baseStates, [`sensor.${PREFIX}monthly_wrap`]: { entity_id: "w", state: "3", attributes: { months: [month] } } } });
  const { el, root } = await wrapRoot({}, hass);
  const panel = () => root.querySelector(".panel.wrap")!;
  assert.match(compact(panel()), /Games 3\.5 ?Hours played 2 ?Games played Elden Ring 3 h Hades II 0\.5 h/);
  await press(el, ".wrap-tab", 3);
  assert.match(compact(panel()), /Longest binge Lupin 3 episodes · Oct 4/);
});

test("monthly wrap leaves out a games block or binge of the wrong shape", async () => {
  const month = {
    month: "2026-10", items: 1, episodes: 1, movies: 0, titles: 1, show_titles: 1, anime_titles: 0, movie_titles: 0,
    minutes: 40, estimated: false, days: new Array(31).fill(0), active_days: 1, weekend_share: 0, best_streak: 1,
    busiest: { day: "2026-10-04", count: 1 }, first_watch: 1, rewatch: 0, top: [], genres: [], firsts: [],
    games: { minutes: "lots", top: "x" },
    binge: { title: "<img src=x onerror=alert(1)>", count: 1, day: "2026-10-04" },
  };
  const hass = makeHass({ states: { ...baseStates, [`sensor.${PREFIX}monthly_wrap`]: { entity_id: "w", state: "1", attributes: { months: [month] } } } });
  const { el, root } = await wrapRoot({}, hass);
  assert.doesNotMatch(compact(root.querySelector(".panel.wrap")), /Hours played/);
  await press(el, ".wrap-tab", 3);
  assert.doesNotMatch(compact(root.querySelector(".panel.wrap")), /Longest binge/);
  assert.equal(root.querySelector(".panel.wrap img[onerror]"), null);
});

test("monthly wrap is left out without the sensor, in compact and when switched off", async () => {
  assert.equal((await wrapRoot({}, without("monthly_wrap"))).root.querySelector(".panel.wrap"), null);
  assert.equal((await wrapRoot({ layout: "compact" })).root.querySelector(".panel.wrap"), null);
  assert.equal((await wrapRoot({ layout: "custom", show_monthly_wrap: false })).root.querySelector(".panel.wrap"), null);
  assert.ok((await wrapRoot({ layout: "custom" })).root.querySelector(".panel.wrap"));
});

test("monthly wrap follows the language", async () => {
  const de = await wrapRoot({}, inLanguage("de"));
  assert.match(compact(de.root.querySelector(".panel.wrap")), /Monatsrückblick/);
  assert.equal(de.root.querySelector(".wrap-month")!.textContent, "Oktober 2026");
  assert.match(compact(de.root.querySelector(".panel.wrap")), /27 Folgen und Filme gesehen/);
  await press(de.el, ".wrap-tab", 3);
  assert.match(compact(de.root.querySelector(".panel.wrap")), /8 Folgen/);
  const pl = await wrapRoot({}, inLanguage("pl"));
  await press(pl.el, ".wrap-tab", 3);
  assert.match(compact(pl.root.querySelector(".panel.wrap")), /8 odcinków/);
  assert.match(compact(pl.root.querySelector(".panel.wrap")), /5 odcinków/);
});

test("the editor offers the monthly wrap switch for the custom layout only", async () => {
  assert.ok(!(await editorFor({})).names.includes("show_monthly_wrap"));
  assert.ok((await editorFor({ layout: "custom" })).names.includes("show_monthly_wrap"));
});

// ------------------------------------------------------------ next up with nothing left, backlog bars

const plain = (el: any) =>
  [...(el.shadowRoot as ShadowRoot).children].filter((n) => n.tagName !== "STYLE").map((n) => n.textContent).join(" ").replace(/\s+/g, " ");
const fullyWatched = { ...lupin, aired_episodes: 25, remaining_episodes: 0, next_episode: { season: 5, number: 1, aired: false } };
const withNextUp = (item: Record<string, unknown>, drop: string[] = []) => {
  const states: Record<string, any> = { ...baseStates, [`sensor.${PREFIX}next_up`]: { entity_id: "n", state: "Lupin", attributes: item } };
  for (const key of drop) delete states[`sensor.${PREFIX}${key}`];
  return makeHass({ states });
};

test("a fully watched show is not offered as next up; the next show with episodes waiting is", async () => {
  const el = await mount({}, withNextUp(fullyWatched));
  const text = plain(el);
  assert.match(text, /Next up Westworld 2016/, "Westworld has episodes waiting");
  assert.doesNotMatch(text, /25 of 25 aired episodes/);
  assert.doesNotMatch(text, /(^|\s)0 remaining/);
  assert.match(text, /30 remaining/);
});

test("with nothing left to watch anywhere, next up says so", async () => {
  const el = await mount({}, withNextUp(fullyWatched, ["catch_up", "shows_waiting"]));
  const text = plain(el);
  assert.match(text, /Nothing up next/);
  assert.doesNotMatch(text, /Lupin\s*2021/);
});

test("a show whose remaining count is missing is still next up", async () => {
  const { remaining_episodes: _gone, ...unknownCount } = lupin as any;
  const el = await mount({}, withNextUp(unknownCount));
  assert.match(plain(el), /Next up.{0,20}Lupin 2021/);
});

test("catch-up bars never look full while episodes wait, and fall back to the size of the backlog", async () => {
  const widthsOf = async (shows: unknown[]) => {
    const hass = makeHass({
      states: { ...baseStates, [`sensor.${PREFIX}catch_up`]: { entity_id: "c", state: "30", attributes: { shows, show_count: shows.length, estimated_minutes: 600 } } },
    });
    const el = await mount({}, hass);
    return [...el.shadowRoot!.querySelectorAll<HTMLElement>(".c-row .progress > span")].map((s) => s.style.width);
  };
  const row = (title: string, remaining: number, extra: Record<string, unknown> = {}) => ({ title, year: 2020, is_anime: false, remaining, tmdb_id: remaining, poster_url: null, ...extra });
  // 20 of 36 waiting: 44.4% watched, never a full bar
  assert.deepEqual(await widthsOf([row("A", 20, { aired_episodes: 36 }), row("B", 4, { aired_episodes: 8 })]), ["44.4%", "50%"]);
  // everything waiting: an empty bar, not a full one
  assert.deepEqual(await widthsOf([row("C", 10, { aired_episodes: 10 })]), ["0%"]);
  // an older integration without the aired count: relative to the biggest backlog
  assert.deepEqual(await widthsOf([row("D", 20), row("E", 5)]), ["100%", "25%"]);
  const el = await mount({});
  assert.equal(el.shadowRoot!.querySelector(".c-row .progress")!.getAttribute("aria-label"), "6 of 36 aired episodes");
});

// ------------------------------------------------------------ app-style wrap pages

const pageRoot = async (config: Record<string, unknown> = {}, hass?: any) => {
  const el = await mount(config, hass);
  return { el, root: el.shadowRoot!, page: () => el.shadowRoot!.querySelector(".wrap-pages")! };
};
const pointer = (el: Element, type: string, x: number, y = 100) => {
  const e = new (dom.window as any).Event(type, { bubbles: true });
  Object.assign(e, { clientX: x, clientY: y });
  el.dispatchEvent(e);
};

test("the monthly wrap is app-style pages by default, tabs when asked for", async () => {
  const { page, root } = await pageRoot();
  assert.ok(page(), "pages are the default");
  assert.equal(root.querySelector(".wrap-tabs"), null);
  const tabs = await pageRoot({ wrap_style: "tabs" });
  assert.equal(tabs.page(), null);
  assert.ok(tabs.root.querySelector(".wrap-tabs"));
});

test("a wrap page has the story bar, the brand, the month, a title, a highlight and the content", async () => {
  const { page } = await pageRoot();
  const p = page();
  assert.ok(p.classList.contains("page-overview"));
  assert.equal(p.querySelectorAll(".wrap-seg").length, 4);
  assert.deepEqual([...p.querySelectorAll(".wrap-seg")].map((x) => x.classList.contains("done")), [true, false, false, false]);
  assert.match(compact(p.querySelector(".wrap-brand")), /^Refract @/);
  assert.equal(p.querySelector(".wrap-kicker")!.textContent, "October 2026");
  assert.equal(p.querySelector(".wrap-title")!.textContent, "Your month, wrapped");
  assert.equal(compact(p.querySelector(".wrap-insight")), "27 items watched");
  assert.equal(p.querySelector(".wrap-hours")!.textContent, "26");
  assert.equal((p.querySelector(".wrap-tap.prev") as HTMLElement).hidden, true, "no page before the first");
  assert.equal((p.querySelector(".wrap-tap.next") as HTMLElement).hidden, false);
});

test("wrap pages: the legend on a colored page uses the page's light text, not the grey theme text", async () => {
  const { el, page } = await pageRoot();
  await press(el, ".wrap-tap.next");
  assert.ok(page().classList.contains("page-tastes"));
  assert.ok(page().querySelector(".legend-row"), "the tastes page has the legend under What you watched");
  const css = String((RefractStatsCard as any).styles.cssText);
  assert.match(css, /\.wrap-pages \.legend-row\s*\{\s*color:\s*rgba\(255,\s*255,\s*255,\s*0\.9\d*\)/);
});

test("wrap pages turn with taps, the story bar, the arrow keys and swipes", async () => {
  const { el, page } = await pageRoot();
  const title = () => page().querySelector(".wrap-title")!.textContent;
  await press(el, ".wrap-tap.next");
  assert.equal(title(), "Your tastes");
  assert.ok(page().classList.contains("page-tastes"));
  assert.equal(compact(page().querySelector(".wrap-insight")), "100% of your watches were brand new");
  assert.deepEqual([...page().querySelectorAll(".wrap-seg")].map((x) => x.classList.contains("done")), [true, true, false, false]);
  await press(el, ".wrap-tap.prev");
  assert.equal(title(), "Your month, wrapped");
  await press(el, ".wrap-seg", 2);
  assert.equal(title(), "Your patterns");
  // the busiest weekday of October 2026, from the days in the sensor
  const days = (baseStates[`sensor.${PREFIX}monthly_wrap`] as any).attributes.months[0].days as number[];
  const perWeekday = new Array(7).fill(0);
  days.forEach((n, i) => (perWeekday[new Date(Date.UTC(2026, 9, i + 1)).getUTCDay()] += n));
  const busiest = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][perWeekday.indexOf(Math.max(...perWeekday))];
  assert.equal(compact(page().querySelector(".wrap-insight")), `Your busiest day of the week was ${busiest}`);
  page().dispatchEvent(new (dom.window as any).KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  await el.updateComplete;
  assert.equal(title(), "Your moments");
  assert.equal(compact(page().querySelector(".wrap-insight")), "The Gentlemen was your most watched title");
  assert.equal((page().querySelector(".wrap-tap.next") as HTMLElement).hidden, true, "no page after the last");
  page().dispatchEvent(new (dom.window as any).KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  await el.updateComplete;
  assert.equal(title(), "Your moments", "stays on the last page");
  // swipe right goes back, swipe left goes on; a short move or a vertical scroll does nothing
  pointer(page(), "pointerdown", 100); pointer(page(), "pointerup", 220);
  await el.updateComplete;
  assert.equal(title(), "Your patterns");
  pointer(page(), "pointerdown", 220); pointer(page(), "pointerup", 100);
  await el.updateComplete;
  assert.equal(title(), "Your moments");
  pointer(page(), "pointerdown", 100); pointer(page(), "pointerup", 130);
  pointer(page(), "pointerdown", 100, 0); pointer(page(), "pointerup", 200, 400);
  await el.updateComplete;
  assert.equal(title(), "Your moments", "a short move or a vertical scroll is not a swipe");
  // the click that follows a swipe is not a tap
  pointer(page(), "pointerdown", 220); pointer(page(), "pointerup", 100);
});

test("wrap pages keep the month arrows and follow the language", async () => {
  const { el, page } = await pageRoot();
  await press(el, ".wrap-arrow", 0);
  assert.equal(page().querySelector(".wrap-kicker")!.textContent, "September 2026");
  const de = await pageRoot({}, inLanguage("de"));
  assert.equal(de.page().querySelector(".wrap-title")!.textContent, "Dein Monat im Rückblick");
  assert.equal(de.page().querySelector(".wrap-kicker")!.textContent, "Oktober 2026");
  await press(de.el, ".wrap-tap.next");
  assert.equal(compact(de.page().querySelector(".wrap-insight")), "100 % deiner Wiedergaben waren neu");
});

// ------------------------------------------------------------ single-section cards

const sectionCard = async (type: string, config: Record<string, unknown> = {}, hass: any = makeHass()) => {
  const el = document.createElement(type) as any;
  el.setConfig({ type: `custom:${type}`, entity: ENTITY, ...config });
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
};
const cardFor = (section: string) => SECTION_CARDS.find((c) => c.section === section)!.type;

test("there is a single-section card for every section, each with its own name", async () => {
  const { SECTION_IDS } = await import("../src/types");
  assert.deepEqual(SECTION_CARDS.map((c) => c.section).sort(), [...SECTION_IDS].sort());
  assert.equal(new Set(SECTION_CARDS.map((c) => c.type)).size, SECTION_CARDS.length, "unique card types");
  for (const info of SECTION_CARDS) {
    assert.match(info.type, /^refract-[a-z0-9-]+-card$/);
    assert.ok(customElements.get(info.type), `${info.type} is defined`);
    assert.match(info.name, /^Refract: /);
    assert.ok(info.description.length > 10);
  }
});

test("a single-section card shows only its section, without the header", async () => {
  for (const [section, selector] of [["next_up", ".panel.next"], ["top_picks", ".panel.picks"], ["monthly_wrap", ".panel.wrap"], ["catchup", ".panel.catchup, .panel"], ["airing", ".panel.airing, .panel"]] as const) {
    const el = await sectionCard(cardFor(section));
    const root = el.shadowRoot as ShadowRoot;
    assert.ok(root.querySelector("ha-card.single"), `${section}: single card`);
    assert.equal(root.querySelector(".header"), null, `${section}: no header`);
    assert.ok(root.querySelector(selector), `${section}: its section`);
    assert.equal(root.querySelectorAll(".panel").length <= 1, true, `${section}: just one panel`);
  }
  const next = plain(await sectionCard(cardFor("next_up")));
  assert.match(next, /Next up/);
  assert.doesNotMatch(next, /Most watched|Monthly wrap|Catch-up|Airing/);
});

test("single-section cards ignore the layout, take their own settings and show a title", async () => {
  const el = await sectionCard(cardFor("top_picks"), { layout: "compact", name: "My leaders", top_picks_items: ["country", "actor"] });
  const root = el.shadowRoot as ShadowRoot;
  assert.equal(root.querySelector(".single-title")!.textContent, "My leaders");
  assert.deepEqual([...root.querySelectorAll(".pick-label")].map((x) => x.textContent), ["Country", "Actor"]);
  const wrap = await sectionCard(cardFor("monthly_wrap"));
  assert.ok((wrap.shadowRoot as ShadowRoot).querySelector(".wrap-pages"), "the monthly wrap card uses pages");
  const tabs = await sectionCard(cardFor("monthly_wrap"), { wrap_style: "tabs" });
  assert.ok((tabs.shadowRoot as ShadowRoot).querySelector(".wrap-tabs"));
  const lang = await sectionCard(cardFor("next_up"), {}, inLanguage("fr"));
  assert.match(plain(lang), /À suivre/);
});

test("a single-section card says so when its section has nothing to show, and sizes itself", async () => {
  const none = await sectionCard(cardFor("monthly_wrap"), {}, without("monthly_wrap"));
  assert.match(plain(none), /Nothing to show here yet/);
  const next = await sectionCard(cardFor("next_up"));
  const catchup = await sectionCard(cardFor("catchup"), { queue_length: 3 });
  assert.equal(next.getCardSize(), 3);
  assert.equal(catchup.getCardSize(), 5);
  assert.ok(next.getGridOptions().columns);
  assert.equal(typeof (customElements.get("refract-stats-card") as any).getStubConfig, "function");
  const stub = (customElements.get(cardFor("next_up")) as any).getStubConfig(makeHass());
  assert.equal(typeof stub.entity, "string");
});

test("the single-section editor offers only what that section needs", async () => {
  const fieldsFor = async (section: string, config: Record<string, unknown> = {}) => {
    const el = (await (customElements.get(cardFor(section)) as any).getConfigElement()) as any;
    el.setConfig({ type: `custom:${cardFor(section)}`, entity: ENTITY, ...config });
    el.hass = makeHass();
    document.body.appendChild(el);
    await el.updateComplete;
    const names: string[] = [];
    const walk = (schema: any[]) => schema.forEach((f) => (f.schema ? walk(f.schema) : names.push(f.name)));
    walk(el.shadowRoot.querySelector("ha-form").schema);
    return { el, names };
  };
  assert.deepEqual((await fieldsFor("streak")).names, ["entity", "name"]);
  assert.deepEqual((await fieldsFor("next_up")).names, ["entity", "name", "show_posters", "show_backdrops", "show_actions", "confirm_actions"]);
  assert.deepEqual((await fieldsFor("monthly_wrap")).names, ["entity", "name", "wrap_style", "wrap_year", "show_backdrops"]);
  assert.deepEqual((await fieldsFor("top_picks")).names, ["entity", "name", "top_picks_items"]);
  assert.deepEqual((await fieldsFor("catchup")).names, ["entity", "name", "queue_length", "show_posters"]);
  // changes stay free of layout keys, and the tile choice sticks
  const { el } = await fieldsFor("top_picks");
  let emitted: any;
  el.addEventListener("config-changed", (e: CustomEvent) => (emitted = e.detail.config));
  const form = el.shadowRoot.querySelector("ha-form");
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, top_picks_items: ["genre"] } } }));
  assert.deepEqual(emitted.top_picks_items, ["genre"]);
  assert.equal(emitted.layout, undefined);
  const card = await sectionCard(cardFor("top_picks"), emitted);
  assert.deepEqual([...(card.shadowRoot as ShadowRoot).querySelectorAll(".pick-label")].map((x) => x.textContent), ["Genre"]);
});

test("the main editor offers the wrap style except in the compact layout", async () => {
  const names = async (config: Record<string, unknown>) => {
    const { editor } = await editorFor(config);
    const out: string[] = [];
    const walk = (schema: any[]) => schema.forEach((f) => (f.schema ? walk(f.schema) : out.push(f.name)));
    editor.shadowRoot.querySelectorAll("ha-form").forEach((form: any) => walk(form.schema));
    return out;
  };
  for (const layout of [undefined, "full", "custom"]) {
    assert.ok((await names(layout ? { layout } : {})).includes("wrap_style"), `wrap_style for ${layout}`);
  }
  assert.ok(!(await names({ layout: "compact" })).includes("wrap_style"));
});

// ------------------------------------------------------------ running month, backdrops, year heatmap

const wrapWith = (months: unknown[]) =>
  makeHass({ states: { ...baseStates, [`sensor.${PREFIX}monthly_wrap`]: { entity_id: "w", state: "27", attributes: { months, pending: 0, firsts_ready: true } } } });
const runningMonth = (extra: Record<string, unknown> = {}) => {
  const days = new Array(30).fill(0);
  days[1] = 3; days[4] = 2; days[8] = 4; // 9 items by the 10th
  return {
    month: "2026-11", items: 9, episodes: 9, movies: 0, titles: 2, show_titles: 2, anime_titles: 0, movie_titles: 0, minutes: 400, estimated: false,
    days, active_days: 3, weekend_share: 22, best_streak: 1, busiest: { day: "2026-11-09", count: 4 }, first_watch: 9, rewatch: 0,
    top: [{ title: "Lupin", kind: "show", anime: false, count: 6, poster: null }], genres: [], firsts: [],
    partial: true, elapsed_days: 10, ...extra,
  };
};
const october = () => (baseStates[`sensor.${PREFIX}monthly_wrap`] as any).attributes.months[0];

test("the running month is the first wrap, in light green and marked so far", async () => {
  const { el, page } = await pageRoot({}, wrapWith([runningMonth(), october()]));
  const p = page();
  assert.ok(p.classList.contains("partial"), "light green");
  assert.equal(compact(p.querySelector(".wrap-kicker")), "November 2026 So far");
  assert.equal(compact(p.querySelector(".wrap-sofar")), "So far");
  assert.equal(p.querySelector(".wrap-title")!.textContent, "Your month so far");
  assert.equal(compact(p.querySelector(".wrap-insight")), "9 items watched · Day 10 of 30");
  assert.equal(p.querySelector(".badge"), null, "no comparison with a month that is over");
  const tiles = [...p.querySelectorAll(".wrap-tiles .tile")].map(tile);
  assert.ok(tiles.includes("0.9 Items / day"), "9 items in 10 days, not in 30");
  await press(el, ".wrap-seg", 2);
  assert.ok(page().classList.contains("partial"), "every page of the month is green");
  assert.equal(page().querySelector(".wrap-title")!.textContent, "Your patterns");
  assert.ok([...page().querySelectorAll(".wrap-tiles .tile")].map(tile).includes("3 of 10 Active days"), "active days of the days so far");
  assert.equal(page().querySelectorAll(".wrap-day").length, 30);
  assert.equal(page().querySelectorAll(".wrap-day.future").length, 20, "the days to come are faded");
  assert.equal(page().querySelectorAll(".wrap-day.future[title=\"\"]").length, 20, "and have no tooltip");
  await press(el, ".wrap-arrow", 0);
  assert.equal(compact(page().querySelector(".wrap-kicker")), "October 2026");
  assert.equal(page().classList.contains("partial"), false);
  assert.equal(page().querySelector(".wrap-sofar"), null);
});

test("the running month in the tabs style says so far too", async () => {
  const { root } = await pageRoot({ wrap_style: "tabs" }, wrapWith([runningMonth(), october()]));
  const panel = root.querySelector(".panel.wrap")!;
  assert.equal(compact(panel.querySelector(".wrap-month")), "November 2026 So far");
  assert.match(compact(panel), /9 items watched · Day 10 of 30/);
  const de = await pageRoot({}, Object.assign(wrapWith([runningMonth(), october()]), { locale: { language: "de", time_zone: "server" }, language: "de" }));
  assert.equal(de.page().querySelector(".wrap-title")!.textContent, "Dein Monat bisher");
  assert.match(compact(de.page().querySelector(".wrap-insight")), /Tag 10 von 30/);
});

test("next up has a blurred poster behind it, which can be turned off", async () => {
  const hass = (poster: string | undefined) =>
    makeHass({ states: { ...baseStates, [`sensor.${PREFIX}next_up`]: { entity_id: "n", state: "Westworld", attributes: { ...westworld, poster_url: poster } } } });
  const url = "https://image.tmdb.org/t/p/w185/w.jpg";
  const on = (await mount({}, hass(url))).shadowRoot!.querySelector(".panel.next")!;
  assert.ok(on.classList.contains("has-backdrop"));
  assert.match((on.querySelector(".backdrop") as HTMLElement).style.backgroundImage, /w\.jpg/);
  assert.equal(on.querySelector(".backdrop")!.getAttribute("aria-hidden"), "true");
  assert.equal((await mount({ show_backdrops: false }, hass(url))).shadowRoot!.querySelector(".backdrop"), null);
  assert.equal((await mount({ show_posters: false }, hass(url))).shadowRoot!.querySelector(".backdrop"), null);
  assert.equal((await mount({}, hass(undefined))).shadowRoot!.querySelector(".backdrop"), null, "no poster, no backdrop");
});

test("the moments page of the wrap has the poster of the top title as a backdrop", async () => {
  const { el, page } = await pageRoot();
  assert.equal(page().querySelector(".wrap-backdrop"), null, "only on the moments page");
  await press(el, ".wrap-seg", 3);
  assert.match((page().querySelector(".wrap-backdrop") as HTMLElement).style.backgroundImage, /gentlemen\.jpg/);
  const off = await pageRoot({ show_backdrops: false });
  await press(off.el, ".wrap-seg", 3);
  assert.equal(off.page().querySelector(".wrap-backdrop"), null);
});

test("the year heatmap shades every day of the last 12 months", async () => {
  const now = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const today = new Date(`${new Date().toLocaleDateString("sv-SE")}T00:00:00Z`);
  const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
  const prev = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
  const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const prevDays = daysIn(prev.getUTCFullYear(), prev.getUTCMonth() + 1);
  const month = (key: string, days: number[]) => ({ ...october(), month: key, days, items: days.reduce((a, b) => a + b, 0), partial: undefined });
  const thisMonthDays = new Array(daysIn(today.getUTCFullYear(), today.getUTCMonth() + 1)).fill(0).map((_, i) => (i + 1 <= today.getUTCDate() ? 1 : 0));
  const wrap = [
    { ...month(ym(today.getUTCFullYear(), today.getUTCMonth() + 1), thisMonthDays), partial: true, elapsed_days: today.getUTCDate() },
    month(ym(prev.getUTCFullYear(), prev.getUTCMonth() + 1), new Array(prevDays).fill(2)),
  ];
  void now; void iso;
  const el = await mount({}, wrapWith(wrap));
  const panel = el.shadowRoot!.querySelector(".panel.heatmap")!;
  assert.ok(panel, "the section is in the full layout");
  assert.equal(panel.querySelector(".label")!.textContent, "Last 12 months");
  const cells = panel.querySelectorAll(".hm-grid .hm");
  assert.equal(cells.length % 7, 0, "whole weeks");
  assert.ok(cells.length >= 53 * 7 - 6 && cells.length <= 54 * 7, `about a year of weeks: ${cells.length}`);
  assert.ok(panel.querySelectorAll(".hm-grid .hm.l4").length >= 1, "the busiest days are the darkest");
  assert.ok(panel.querySelectorAll(".hm-grid .hm.l2").length >= 1, "days with half of the most are lighter");
  assert.equal(panel.querySelectorAll(".hm-legend .hm").length, 5);
  assert.deepEqual([...panel.querySelectorAll(".hm-legend span:not(.hm)")].map((s) => s.textContent), ["Less", "More"]);
  assert.equal(panel.querySelectorAll(".hm-rows span").length, 7);
  assert.ok(panel.querySelectorAll(".hm-months span").length >= 8, "month names above the weeks");
  const tiles = [...panel.querySelectorAll(".wrap-tiles .tile")].map(tile);
  const items = today.getUTCDate() + 2 * prevDays;
  assert.deepEqual(tiles, [`${items} Items`, `${today.getUTCDate() + prevDays} Active days`, `${today.getUTCDate() + prevDays} days Best streak`]);
  const today_cell = [...cells].filter((c) => c.getAttribute("title") && !c.classList.contains("outside")).pop()!;
  assert.match(today_cell.getAttribute("title")!, /: 1$/, "a tooltip with the day and the count");
});

test("the year heatmap says so when nothing was watched, and is left out without the sensor, in compact and when off", async () => {
  assert.match(compact((await mount({}, wrapWith([]))).shadowRoot!.querySelector(".panel.heatmap")), /Nothing watched in the last 12 months/);
  assert.equal((await mount({}, without("monthly_wrap"))).shadowRoot!.querySelector(".panel.heatmap"), null);
  assert.equal((await mount({ layout: "compact" })).shadowRoot!.querySelector(".panel.heatmap"), null);
  assert.equal((await mount({ layout: "custom", show_year_heatmap: false })).shadowRoot!.querySelector(".panel.heatmap"), null);
  assert.ok((await mount({ layout: "custom" })).shadowRoot!.querySelector(".panel.heatmap"));
  const card = await sectionCard(cardFor("year_heatmap"));
  assert.ok((card.shadowRoot as ShadowRoot).querySelector(".panel.heatmap"));
  assert.match(compact((await sectionCard(cardFor("year_heatmap"), {}, makeHass())).shadowRoot!.querySelector(".label")), /12/);
});

test("the editor offers the backdrop and heatmap switches", async () => {
  assert.ok((await editorFor({})).names.includes("show_backdrops"));
  assert.ok((await editorFor({ layout: "custom" })).names.includes("show_year_heatmap"));
  assert.ok(!(await editorFor({})).names.includes("show_year_heatmap"));
});

// ------------------------------------------------------------ Refract can't be reached

const allStates = (state: string, user?: { is_admin: boolean }) => {
  const states: Record<string, any> = {};
  for (const [id, e] of Object.entries(baseStates)) states[id] = { ...(e as any), state };
  return Object.assign(makeHass({ states }), user ? { user } : {});
};

test("when every Refract sensor is unavailable the card says Refract can't be reached", async () => {
  const el = await mount({}, allStates("unavailable"));
  const text = plain(el);
  assert.match(text, /Refract can't be reached/);
  assert.match(text, /as soon as the integration can reach Refract/);
  assert.equal(el.shadowRoot!.querySelector(".panel"), null, "no empty sections");
  assert.equal(el.shadowRoot!.querySelector(".header"), null);
  assert.equal(el.shadowRoot!.querySelector(".unreachable-button"), null, "only administrators get the shortcut");
  assert.equal(el.shadowRoot!.querySelector("[role=status]")!.tagName, "DIV");
});

test("administrators get a shortcut to the integration", async () => {
  const el = await mount({}, allStates("unavailable", { is_admin: true }));
  const button = el.shadowRoot!.querySelector(".unreachable-button") as HTMLButtonElement;
  assert.equal(button.textContent!.trim(), "Check the integration");
  let navigated: any;
  (dom.window as any).addEventListener("location-changed", (e: any) => (navigated = e.detail));
  button.click();
  assert.equal(dom.window.location.pathname, "/config/integrations/integration/refract");
  assert.deepEqual(navigated, { replace: false });
});

test("before the first update the card says it is waiting, and a working card is not affected", async () => {
  const waiting = plain(await mount({}, allStates("unknown", { is_admin: true })));
  assert.match(waiting, /Waiting for Refract/);
  assert.match(waiting, /first update has not arrived/);
  assert.doesNotMatch(waiting, /Check the integration/);
  // one usable sensor is enough for the normal card, with the unavailable sections left out
  const states: Record<string, any> = {};
  for (const [id, e] of Object.entries(baseStates)) states[id] = { ...(e as any), state: id.endsWith("_top_picks") ? (e as any).state : "unavailable" };
  const partly = plain(await mount({}, makeHass({ states })));
  assert.doesNotMatch(partly, /can't be reached|Waiting for Refract/);
});

test("single-section cards and other languages show the state too", async () => {
  const card = await sectionCard(cardFor("next_up"), {}, allStates("unavailable"));
  assert.ok((card.shadowRoot as ShadowRoot).querySelector("ha-card.single.unreachable"));
  assert.match(plain(card), /Refract can't be reached/);
  const de = Object.assign(allStates("unavailable"), { locale: { language: "de", time_zone: "server" }, language: "de" });
  assert.match(plain(await mount({}, de)), /Refract ist nicht erreichbar/);
  const pl = Object.assign(allStates("unknown"), { locale: { language: "pl", time_zone: "server" }, language: "pl" });
  assert.match(plain(await mount({}, pl)), /Oczekiwanie na Refract/);
});

// ------------------------------------------------------------------ yearly wrap

const yearEntry = (over: Record<string, unknown> = {}) => ({
  year: 2026, items: 400, episodes: 380, movies: 20, titles: 60, show_titles: 40, anime_titles: 5, movie_titles: 15,
  minutes: 30000, estimated: false,
  months: [30, 20, 40, 35, 45, 30, 25, 40, 35, 50, 30, 20],
  active_days: 200, weekend_share: 40, best_streak: 12,
  busiest_day: { day: "2026-10-31", count: 6 }, busiest_month: { month: 10, count: 50 },
  first_watch: 360, rewatch: 40,
  top: [
    { title: "Westworld", kind: "show", anime: false, count: 40, poster: null },
    { title: "Dune", kind: "movie", anime: false, count: 2, poster: null },
  ],
  genres: [{ name: "Drama", titles: 20 }, { name: "Comedy", titles: 10 }],
  ...over,
});
const withYears = (years: unknown[]) => {
  const key = `sensor.${PREFIX}monthly_wrap`;
  return makeHass({ states: { ...baseStates, [key]: { ...baseStates[key], attributes: { ...baseStates[key].attributes, years } } } });
};
const at = (iso: string) => mock.timers.enable({ apis: ["Date"], now: new Date(iso) });
const yearBody = (el: any) => compact(el.shadowRoot!.querySelector(".panel.wrap"));

test("yearly wrap: the Year switch shows in December and January, always, or never", async () => {
  const years = [yearEntry({ partial: true, elapsed_days: 160 })];
  try {
    at("2026-06-15T12:00:00Z");
    assert.equal((await wrapRoot({}, withYears(years))).root.querySelector(".wrap-view"), null, "June: not offered");
    assert.ok((await wrapRoot({ wrap_year: "always" }, withYears(years))).root.querySelector(".wrap-view"), "always");
    mock.timers.reset();
    at("2026-12-10T12:00:00Z");
    assert.equal((await wrapRoot({}, withYears(years))).root.querySelector(".wrap-view")!.textContent!.trim(), "Year", "December");
    assert.equal((await wrapRoot({ wrap_year: "never" }, withYears(years))).root.querySelector(".wrap-view"), null, "never");
    assert.equal((await wrapRoot({}, withYears([]))).root.querySelector(".wrap-view"), null, "nothing to show");
    mock.timers.reset();
    at("2027-01-05T12:00:00Z");
    assert.ok((await wrapRoot({}, withYears(years))).root.querySelector(".wrap-view"), "January");
  } finally {
    mock.timers.reset();
  }
});

test("yearly wrap: the year overview, the previous year and the way back to the months", async () => {
  const years = [yearEntry(), yearEntry({ year: 2025, minutes: 20000 })];
  const { el } = await wrapRoot({ wrap_year: "always" }, withYears(years));
  assert.equal(compact(el.shadowRoot!.querySelector(".wrap-month")), "October 2026", "opens on the months");
  await press(el, ".wrap-view");
  const t = yearBody(el);
  assert.equal(el.shadowRoot!.querySelector(".wrap-month")!.textContent!.trim(), "2026");
  assert.match(t, /Yearly wrap/);
  assert.match(t, /400 items watched/);
  assert.equal(el.shadowRoot!.querySelector(".wrap-hours")!.textContent, "500", "30000 minutes");
  assert.match(t, /\+50% vs 2025/, "against the year before");
  assert.deepEqual([...el.shadowRoot!.querySelectorAll(".wrap-tiles .tile")].map(tile).slice(0, 4), ["380 Episodes", "15 Movies", "40 Shows", "5 Anime"]);
  assert.equal(el.shadowRoot!.querySelector(".wrap-view")!.textContent!.trim(), "Months");
  await press(el, ".wrap-view");
  assert.equal(compact(el.shadowRoot!.querySelector(".wrap-month")), "October 2026", "back to the months");
});

test("yearly wrap: the arrows go between years, and the running year says so far", async () => {
  try {
    at("2026-04-10T12:00:00Z"); // day 100 of 2026: the test data's running year (it failed once 2027 began)
    const years = [yearEntry({ partial: true, elapsed_days: 100 }), yearEntry({ year: 2025 })];
    const { el } = await wrapRoot({ wrap_year: "always" }, withYears(years));
    await press(el, ".wrap-view");
    assert.equal(compact(el.shadowRoot!.querySelector(".wrap-month")), "2026 So far");
    assert.match(yearBody(el), /Day 100 of 365/);
    assert.doesNotMatch(yearBody(el), /vs 2025/, "no comparison for a year that is not over");
    const arrows = el.shadowRoot!.querySelectorAll(".wrap-arrow");
    assert.equal((arrows[1] as HTMLButtonElement).disabled, true, "already on the newest year");
    await press(el, ".wrap-arrow", 0);
    assert.equal(el.shadowRoot!.querySelector(".wrap-month")!.textContent!.trim(), "2025");
    assert.equal((el.shadowRoot!.querySelectorAll(".wrap-arrow")[0] as HTMLButtonElement).disabled, true, "no older year");
  } finally {
    mock.timers.reset();
  }
});

test("yearly wrap: in January it opens on the year that just ended", async () => {
  try {
    at("2027-01-05T12:00:00Z");
    const years = [yearEntry({ year: 2027, partial: true, elapsed_days: 5, items: 3 }), yearEntry()];
    const { el } = await wrapRoot({}, withYears(years));
    await press(el, ".wrap-view");
    assert.equal(el.shadowRoot!.querySelector(".wrap-month")!.textContent!.trim(), "2026");
  } finally {
    mock.timers.reset();
  }
});

test("yearly wrap: tastes, months chart and most watched", async () => {
  const years = [yearEntry({ partial: true, elapsed_days: 200 })];
  const { el } = await wrapRoot({ wrap_year: "always" }, withYears(years));
  await press(el, ".wrap-view");
  await press(el, ".wrap-tab", 1);
  const tastes = yearBody(el);
  assert.match(tastes, /Shows · 67%/);
  assert.match(tastes, /Drama 20/);
  assert.match(tastes, /90%First watch · 360 new/);
  await press(el, ".wrap-tab", 2);
  const bars = [...el.shadowRoot!.querySelectorAll(".wrap-months .wrap-day")];
  assert.equal(bars.length, 12, "one bar per month");
  assert.ok(bars[9].classList.contains("peak"), "October is the busiest");
  assert.ok(bars[7].classList.contains("future") && !bars[5].classList.contains("future"), "200 days in: July is the last month that has happened");
  assert.match(yearBody(el), /Busiest month: October · 50/);
  assert.match(yearBody(el), /Busiest day: Oct 31 · 6 items/);
  assert.match(yearBody(el), /Jan.*Dec/);
  await press(el, ".wrap-tab", 3);
  const top = [...el.shadowRoot!.querySelectorAll(".wrap-top-row")].map((r) => compact(r));
  assert.deepEqual(top, ["Westworld 40 episodes", "Dune 2 plays"]);
  assert.doesNotMatch(yearBody(el), /Firsts/, "no countries for a whole year");
});

test("yearly wrap: the app-style pages say your year, wrapped", async () => {
  const years = [yearEntry()];
  const el = await mount({ wrap_year: "always" }, withYears(years));
  await press(el, ".wrap-view");
  const root = el.shadowRoot!;
  assert.equal(compact(root.querySelector(".wrap-title")), "Your year, wrapped");
  assert.equal(compact(root.querySelector(".wrap-kicker")), "2026");
  await press(el, ".wrap-tap.next");
  await press(el, ".wrap-tap.next");
  assert.equal(compact(root.querySelector(".wrap-title")), "Your year in months");
  assert.match(compact(root.querySelector(".wrap-insight")), /Your busiest month was October/);
});

test("wrap pages: white text stays readable on every page color, also inside the glass panels", () => {
  const css = String((RefractStatsCard as any).styles.cssText);
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const glass = (hex: string, alpha: number) => {
    const mixed = [1, 3, 5].map((i) => Math.round(255 * alpha + parseInt(hex.slice(i, i + 2), 16) * (1 - alpha)));
    return lum("#" + mixed.map((c) => c.toString(16).padStart(2, "0")).join(""));
  };
  const rules = [...css.matchAll(/\.wrap-pages[^{]*\{[^}]*--p1:\s*(#[0-9a-f]{6});\s*--p2:\s*(#[0-9a-f]{6});/gi)];
  assert.ok(rules.length >= 5, "the overview, tastes, patterns, moments and running-month palettes");
  for (const [rule, p1, p2] of rules) {
    assert.ok(contrast(1, lum(p1)) >= 4.5, `${rule.slice(0, 40)}: white on ${p1}`);
    assert.ok(contrast(1, lum(p2)) >= 4.5, `${rule.slice(0, 40)}: white on ${p2}`);
    assert.ok(contrast(1, glass(p1, 0.12)) >= 4.5, `${p1}: white in the insight panel`);
  }
});

test("the card stops its transitions when the viewer asks to reduce motion", () => {
  const css = String((RefractStatsCard as any).styles.cssText);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\{[^}]*transition:\s*none !important/);
});

// ------------------------------------------------------------- upcoming movies and games (0.15.0)
const { isoDay } = await import("../src/format");
const plusDays = (n: number) => {
  const d = new Date(`${isoDay(new Date())}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const STEAM = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/7f88aa0b2b3c1c7a1f1d3c5e2a4b6c8d9e0f1a2b/library_capsule.jpg?t=1794488577";

function withUpcoming(movies: unknown[] | null, games: unknown[] | null) {
  const extra: Record<string, any> = {};
  if (movies) extra[`sensor.${PREFIX}upcoming_movies`] = { entity_id: "m", state: String(movies.length), attributes: { movies } };
  if (games) extra[`sensor.${PREFIX}upcoming_games`] = { entity_id: "g", state: String(games.length), attributes: { games } };
  return makeHass({ states: { ...baseStates, ...extra } });
}

test("upcoming movies: poster, date and kind, a countdown, and the soonest highlighted", async () => {
  const hass = withUpcoming(
    [
      { title: "The Long Orbit", date: plusDays(2), kind: "theatrical", poster: "https://image.tmdb.org/t/p/w185/lo.jpg" },
      { title: "Glass Harbor", date: plusDays(23), kind: "digital", poster: null },
      { title: "Northline", date: plusDays(100), kind: null, poster: "https://evil.example/x.jpg" },
    ],
    null,
  );
  const el = await mount({}, hass);
  const panel = el.shadowRoot!.querySelector(".panel.upcoming.movies")!;
  assert.ok(panel, "the section is there");
  assert.match(panel.querySelector(".panel-head")!.textContent!, /Upcoming movies\s+3 coming up/);
  const rows = [...panel.querySelectorAll(".u-row")];
  assert.equal(rows.length, 3);
  assert.equal(rows[0].querySelector("img")!.getAttribute("src"), "https://image.tmdb.org/t/p/w185/lo.jpg");
  assert.match(rows[0].querySelector(".u-sub")!.textContent!, /In theaters/);
  assert.match(rows[0].querySelector(".u-when")!.textContent!, /in 2 days/);
  assert.ok(rows[0].classList.contains("soon"), "within a week: highlighted");
  assert.equal(rows[1].querySelector("img"), null, "no poster: the icon stays");
  assert.equal((rows[1].querySelector("ha-icon") as any).icon, "mdi:movie-open-outline");
  assert.match(rows[1].querySelector(".u-sub")!.textContent!, /Digital/);
  assert.match(rows[1].querySelector(".u-when")!.textContent!, /in 3 weeks/);
  assert.ok(!rows[1].classList.contains("soon"));
  assert.equal(rows[2].querySelector("img"), null, "an image from anywhere but TMDB is dropped");
  assert.doesNotMatch(rows[2].querySelector(".u-sub")!.textContent!, /·/, "no kind: the date alone");
  assert.match(rows[2].querySelector(".u-when")!.textContent!, /in 3 months/);
});

test("upcoming games: Steam covers, the gamepad icon without one, and Out today", async () => {
  const hass = withUpcoming(null, [
    { title: "Starfall Tactics", date: plusDays(0), cover: STEAM },
    { title: "Rift Runners", date: plusDays(8), cover: null },
    { title: "Fake", date: plusDays(9), cover: "https://shared.akamai.steamstatic.com.evil.example/store_item_assets/steam/apps/1/x.jpg" },
  ]);
  const el = await mount({}, hass);
  const rows = [...el.shadowRoot!.querySelectorAll(".panel.upcoming.games .u-row")];
  assert.equal(rows.length, 3);
  assert.equal(rows[0].querySelector("img")!.getAttribute("src"), STEAM);
  assert.match(rows[0].querySelector(".u-when")!.textContent!, /Out today/);
  assert.ok(rows[0].classList.contains("soon"));
  assert.equal(rows[1].querySelector("img"), null);
  assert.equal((rows[1].querySelector("ha-icon") as any).icon, "mdi:gamepad-variant-outline");
  assert.match(rows[1].querySelector(".u-when")!.textContent!, /in 8 days/);
  assert.ok(!rows[1].classList.contains("soon"), "8 days away is not highlighted");
  assert.equal(rows[2].querySelector("img"), null, "a look-alike host is dropped");
});

test("upcoming sections: hidden without their sensor, an empty message, posters off and the row limit", async () => {
  let el = await mount({});
  assert.equal(el.shadowRoot!.querySelector(".panel.upcoming"), null, "no sensors (no TMDB key, older integration): no sections");

  el = await mount({}, withUpcoming([], []));
  assert.match(text(el), /No watchlist movies coming out in the next year/);
  assert.match(text(el), /No planned games coming out in the next year/);

  const games = Array.from({ length: 7 }, (_, i) => ({ title: `Game ${i}`, date: plusDays(i + 1), cover: STEAM }));
  el = await mount({ upcoming_length: 3, show_posters: false }, withUpcoming(null, games));
  const panel = () => el.shadowRoot!.querySelector(".panel.upcoming.games")!;
  assert.equal(panel().querySelectorAll(".u-row").length, 3);
  assert.equal(panel().querySelector("img"), null, "posters turned off: icons only");
  await click(el, panel().querySelector(".link"));
  assert.equal(panel().querySelectorAll(".u-row").length, 7);
});

test("upcoming sections have their own cards and can be switched off in the custom layout", async () => {
  const types = SECTION_CARDS.map((c) => c.type);
  assert.ok(types.includes("refract-upcoming-movies-card") && types.includes("refract-upcoming-games-card"));
  const hass = withUpcoming([{ title: "A", date: plusDays(3), kind: null, poster: null }], [{ title: "B", date: plusDays(3), cover: null }]);
  const el = await mount({ layout: "custom", show_upcoming_movies: false }, hass);
  assert.equal(el.shadowRoot!.querySelector(".panel.upcoming.movies"), null);
  assert.ok(el.shadowRoot!.querySelector(".panel.upcoming.games"));
});
