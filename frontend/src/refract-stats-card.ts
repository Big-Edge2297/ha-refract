import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { defineOnce } from "./define";
import { loadEditor } from "./lazy";
import { styleMap } from "lit/directives/style-map.js";
import { CARD_TYPE, DOMAIN, EDITOR_TYPE } from "./const";
import { discover, type Discovery } from "./discovery";
import { ensureFlagFont, flagEmoji } from "./flags";
import { blendedBarStyle, countdown, dateFormat, daysBetween, durationParts, durationText, fmtNumber, funStatText, isoDay, pace, regionName, shares, sparkPoints, streakDots, timeOfDay, weekdayName } from "./format";
import { languageOf, t, tn } from "./localize";
import { buildModel, showKey, type Average, type CatchupShow, type Model, type ShowItem, type TopPick, type UpcomingItem, type WrapBinge, type WrapGames, type WrapYear } from "./model";
import { clampPercent, safeColor, steamImage, tmdbImage } from "./safe";
import { cardStyles } from "./styles";
import {
  DEFAULT_CONFIG,
  PICK_KINDS,
  layoutSections,
  resolveLayout,
  type HomeAssistant,
  type PickKind,
  type RefractCardConfig,
  type SectionId,
} from "./types";

type ResolvedConfig = RefractCardConfig & Required<Pick<RefractCardConfig, keyof typeof DEFAULT_CONFIG>>;
type ActionState = "idle" | "confirm" | "busy" | "done" | "error";

@defineOnce(CARD_TYPE)
export class RefractStatsCard extends LitElement {
  static styles = cardStyles;

  @property({ attribute: false }) public hass!: HomeAssistant;

  @state() private _config?: RefractCardConfig;
  @state() private _catchupExpanded = false;
  @state() private _airingExpanded = false;
  @state() private _upcomingExpanded: Partial<Record<"movies" | "games", boolean>> = {};
  /** Most watched tiles that show their runners-up. */
  @state() private _openPicks: PickKind[] = [];
  /** Monthly wrap: which month (0 is the newest) and which tab. */
  /** The month the wrap shows (YYYY-MM), so it stays put when a new month starts; none = the newest. */
  @state() private _wrapMonth?: string;
  @state() private _wrapView: "month" | "year" = "month";
  /** The year the yearly wrap shows, so it stays put when a new year starts; none = the default. */
  @state() private _wrapYear?: number;
  @state() private _wrapTab: "overview" | "tastes" | "patterns" | "moments" = "overview";
  @state() private _actionState: ActionState = "idle";
  @state() private _actionError = "";

  /** Set by the single-section cards: the one section this card shows. */
  protected _only?: SectionId;
  private _cfg!: ResolvedConfig;
  private _swipe?: { x: number; y: number };
  private _swipedAt = 0;
  private _disc?: Discovery;
  private _discAt = 0;
  private _discFor?: { config: RefractCardConfig; entities: unknown; devices: unknown };
  private _actionTimer?: number;
  /** Show picked in the catch-up backlog to take over the Next up tile. Not persisted. */
  private _selected?: string;
  /** Which episode the confirm / busy state belongs to, so it can't leak onto another one. */
  private _actionTarget = "";

  // ------------------------------------------------------------ HA hooks

  public static async getConfigElement(): Promise<HTMLElement> {
    await loadEditor();
    return document.createElement(EDITOR_TYPE);
  }

  public static getStubConfig(hass: HomeAssistant): Partial<RefractCardConfig> {
    const registry = hass?.entities ?? {};
    const ids = Object.keys(registry).filter((id) => id.startsWith("sensor.") && registry[id].platform === DOMAIN);
    const fallback = Object.keys(hass?.states ?? {}).filter((id) => id.startsWith("sensor.refract_"));
    const pool = ids.length ? ids : fallback;
    const entity = pool.find((id) => id.endsWith("_next_up")) ?? pool[0] ?? "";
    return { entity };
  }

  public setConfig(config: RefractCardConfig): void {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    const clean: Record<string, unknown> = Object.fromEntries(
      Object.entries(config).filter(([, v]) => v !== undefined && v !== null),
    );
    // `show_queue` was renamed to `show_catchup`; old configs keep working.
    if (clean.show_queue !== undefined && clean.show_catchup === undefined) clean.show_catchup = clean.show_queue;
    this._config = config;
    this._cfg = { ...DEFAULT_CONFIG, ...clean } as ResolvedConfig;
    this._disc = undefined;
  }

  public getCardSize(): number {
    if (!this._cfg) return 12;
    const c = this._cfg;
    const sizes: Record<SectionId, number> = {
      hero: 3,
      watch_time: 2,
      library: 2,
      still_to_finish: 3,
      streak: 3,
      average: 0,
      last_7_days: 3,
      top_picks: 6,
      monthly_wrap: 7,
      year_heatmap: 5,
      next_up: 3,
      catchup: 2 + Math.min(c.queue_length, 5),
      airing: 2 + Math.min(c.airing_length, 5),
      upcoming_movies: 1 + Math.ceil(Math.min(c.upcoming_length, 5) * 1.5),
      upcoming_games: 1 + Math.ceil(Math.min(c.upcoming_length, 5) * 1.5),
    };
    if (this._only) return Math.max(1, sizes[this._only] || sizes.streak);
    const shown = layoutSections(resolveLayout(this._config), c);
    return 1 + shown.reduce((sum, id) => sum + sizes[id], 0);
  }

  public getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" as const };
  }

  // -------------------------------------------------------- lifecycle

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (!this._config || !this.hass) return false;
    const keys = [...changed.keys()];
    if (keys.some((k) => k !== "hass")) return true;
    const old = changed.get("hass") as HomeAssistant | undefined;
    if (!old) return true;
    if (old.locale !== this.hass.locale || old.entities !== this.hass.entities || old.devices !== this.hass.devices) return true;
    for (const id of Object.values(this._discovery().entities)) {
      if (old.states[id] !== this.hass.states[id]) return true;
    }
    return false;
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearTimeout(this._actionTimer);
  }

  private _discovery(): Discovery {
    const h = this.hass;
    const cfg = this._config!;
    const stale =
      !this._disc ||
      !this._discFor ||
      this._discFor.config !== cfg ||
      this._discFor.entities !== h.entities ||
      this._discFor.devices !== h.devices ||
      // nothing found yet (the integration is still starting): look again, but not on every state change
      // in the house, which can be many a second; every few seconds is soon enough
      (Object.keys(this._disc.entities).length === 0 && Date.now() - this._discAt > 5000);
    if (stale) {
      this._disc = discover(h, cfg);
      this._discFor = { config: cfg, entities: h.entities, devices: h.devices };
      this._discAt = Date.now();
    }
    return this._disc!;
  }

  // ------------------------------------------------------------ render

  protected updated(changed: PropertyValues): void {
    super.updated?.(changed);
    // the heatmap is wider than a phone: start at the latest weeks, once
    this.renderRoot?.querySelectorAll<HTMLElement>(".hm-scroll:not([data-init])").forEach((el) => {
      el.scrollLeft = el.scrollWidth;
      el.setAttribute("data-init", "1");
    });
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) return nothing;
    const c = this._cfg;
    if (!c.entity && !c.device_id && !c.entities) return this._message(t(this.hass, "empty.no_entity"));

    const discovery = this._discovery();
    const m = buildModel(this.hass, discovery, c);
    if (!m.found) {
      return this._message(t(this.hass, "empty.not_found", { entity: c.entity ?? c.device_id ?? "" }));
    }

    if (m.status !== "ok") return this._unreachable(m.status);

    const posters = c.show_posters && m.hasPosters;
    const all: Record<SectionId, () => TemplateResult | typeof nothing> = {
      hero: () => this._hero(m),
      watch_time: () => this._watchTime(m),
      still_to_finish: () => this._finish(m),
      library: () => this._library(m),
      streak: () => (m.streak ? this._streak(m) : nothing),
      average: () => this._average(m),
      last_7_days: () => this._last7(m),
      top_picks: () => this._topPicks(m),
      monthly_wrap: () => this._monthlyWrap(m),
      year_heatmap: () => this._yearHeatmap(m),
      next_up: () => this._next(m, posters),
      catchup: () => this._catchup(m, posters),
      airing: () => this._airing(m),
      upcoming_movies: () => this._upcoming("movies", m.upcomingMovies),
      upcoming_games: () => this._upcoming("games", m.upcomingGames),
    };

    // A single-section card shows just its section, without the header
    if (this._only) {
      const part = all[this._only]();
      return html`<ha-card class="single single-${this._only}" style=${styleMap(this._colorVars())}>
        ${c.name ? html`<div class="single-title">${c.name}</div>` : nothing}
        ${part === nothing ? html`<div class="empty">${t(this.hass, "empty.section")}</div>` : part}
      </ha-card>`;
    }

    // Streak and average share a row when they end up next to each other.
    const body: Array<TemplateResult | typeof nothing> = [];
    let row: TemplateResult[] = [];
    const flush = () => {
      if (row.length) body.push(html`<div class="grid">${row}</div>`);
      row = [];
    };
    for (const id of layoutSections(resolveLayout(this._config), c)) {
      const part = all[id]();
      if (part === nothing) continue;
      if (id === "streak" || id === "average") {
        row.push(part);
      } else {
        flush();
        body.push(part);
      }
    }
    flush();

    return html`<ha-card style=${styleMap(this._colorVars())}> ${this._header(m)} ${body} </ha-card>`;
  }

  /** Refract can't be reached (or hasn't answered yet): say so, instead of an empty card. */
  private _unreachable(status: "unavailable" | "waiting"): TemplateResult {
    const key = status === "waiting" ? "waiting" : "unavailable";
    const admin = (this.hass as { user?: { is_admin?: boolean } } | undefined)?.user?.is_admin;
    const open = () => {
      window.history.pushState(null, "", "/config/integrations/integration/refract");
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    };
    return html`<ha-card class="${this._only ? "single" : ""} unreachable">
      <div class="unreachable-body" role="status">
        <ha-icon icon=${status === "waiting" ? "mdi:timer-sand" : "mdi:cloud-off-outline"}></ha-icon>
        <div class="unreachable-title">${t(this.hass, `${key}.title`)}</div>
        <div class="unreachable-text">${t(this.hass, `${key}.text`)}</div>
        ${admin && status === "unavailable"
          ? html`<button type="button" class="unreachable-button" @click=${open}>${t(this.hass, "unavailable.check")}</button>`
          : nothing}
      </div>
    </ha-card>`;
  }

  private _message(text: string): TemplateResult {
    return html`<ha-card><div class="empty" style="padding:16px">${text}</div></ha-card>`;
  }

  private _colorVars(): Record<string, string> {
    const c = this._cfg;
    const vars: Record<string, string> = {};
    const set = (name: string, value: unknown) => {
      const color = safeColor(value);
      if (color) vars[name] = color;
    };
    set("--refract-color-movies", c.color_movies);
    set("--refract-color-shows", c.color_shows);
    set("--refract-color-anime", c.color_anime);
    set("--refract-color-games", c.color_games);
    set("--refract-color-accent", c.color_accent);
    return vars;
  }

  // ------------------------------------------------------------ header

  private _header(m: Model): TemplateResult {
    const last = m.last;
    const episode =
      last?.season !== undefined && last?.episode !== undefined ? ` S${last.season} E${last.episode}` : "";
    return html`<div class="header">
      <div class="brand">
        <ha-icon icon="mdi:chart-donut"></ha-icon>
        <span class="name">${m.accountMain}</span>
        ${m.accountSub ? html`<span class="sub">${m.accountSub}</span>` : nothing}
      </div>
      ${last
        ? html`<span class="last" title="${t(this.hass, "header.last_watched")}">
            ${last.title ? html`${last.title}${episode} · ` : nothing}<ha-relative-time
              .hass=${this.hass}
              .datetime=${last.iso}
            ></ha-relative-time>
          </span>`
        : nothing}
    </div>`;
  }

  // -------------------------------------------------------------- hero

  private _hero(m: Model): TemplateResult | typeof nothing {
    const lang = languageOf(this.hass);
    const c = this._cfg;
    const total = m.minutes.total;
    // [label, value]
    const tiles: Array<[string, number | undefined]> = [
      [t(this.hass, "hero.titles"), m.library.total],
      [t(this.hass, "hero.movies"), m.moviesWatched],
      [t(this.hass, "hero.tv_shows"), m.showTitlesWatched],
      [t(this.hass, "hero.anime"), m.animeTitlesWatched],
      [t(this.hass, "hero.games"), m.gamesPlayed],
      [t(this.hass, "hero.episodes"), m.episodesWatched],
    ];
    const visibleTiles = tiles.filter(([, v]) => v !== undefined) as Array<[string, number]>;
    // 1-3 tiles in one row, four in two rows of two, five or six in rows of three
    const columns = visibleTiles.length <= 3 ? Math.max(1, visibleTiles.length) : visibleTiles.length === 4 ? 2 : 3;
    if (total === undefined && visibleTiles.length === 0) return nothing;

    const fun = c.fun_stat && total !== undefined ? funStatText(this.hass, total, c.fun_stat_mode) : undefined;
    return html`<div>
      <div class="hero">
        ${total !== undefined
          ? html`<div class="hero-main">
              <div class="label">${t(this.hass, "hero.total")}</div>
              <div class="big ${c.duration_format === "months" ? "short" : ""}">
                ${durationParts(total, c.duration_format, lang).map(
                  (p, i) =>
                    html`<span class="part"
                        ><span class="num ${i > 0 ? "second" : ""}">${p.value}</span>
                        <span class="unit">${c.duration_format === "months" ? p.short : tn(this.hass, p.unit, p.n)}</span></span
                      >
                    `,
                )}
              </div>
              ${fun ? html`<div class="fun"><ha-icon icon="mdi:shimmer"></ha-icon><span>${fun}</span></div>` : nothing}
            </div>`
          : nothing}
        ${visibleTiles.length
          ? html`<div class="tiles" style="--cols:${columns}">
              ${visibleTiles.map(
                ([label, value]) =>
                  html`<div class="tile">
                    <div class="label">${label}</div>
                    <div class="value">${fmtNumber(value, lang)}</div>
                  </div>`,
              )}
            </div>`
          : nothing}
      </div>
    </div>`;
  }

  // ----------------------------------------------------------- library

  private _library(m: Model): TemplateResult | typeof nothing {
    const lang = languageOf(this.hass);
    const lib = m.library;
    const COLORS: Record<string, string> = {
      completed: "var(--c-completed)",
      up_to_date: "var(--c-up-to-date)",
      in_progress: "var(--c-in-progress)",
      planned: "var(--c-watchlist)",
      on_hold: "var(--c-on-hold)",
      dropped: "var(--c-dropped)",
    };
    const LABELS: Record<string, string> = { planned: "status.watchlist" };
    const labelOf = (key: string): string => {
      const i18n = LABELS[key] ?? `status.${key}`;
      const known = t(this.hass, i18n);
      if (known !== i18n) return known;
      const words = key.replace(/_/g, " ");
      return words.charAt(0).toUpperCase() + words.slice(1);
    };
    // Every status Refract reports; without that data, the four known ones plus "Other".
    const statuses: Array<[string, number, string]> = lib.statuses
      ? lib.statuses.map((x): [string, number, string] => [labelOf(x.key), x.count, COLORS[x.key] ?? "var(--track)"])
      : (
          [
            ["status.completed", lib.completed, "var(--c-completed)"],
            ["status.up_to_date", lib.upToDate, "var(--c-up-to-date)"],
            ["status.in_progress", lib.inProgress, "var(--c-in-progress)"],
            ["status.watchlist", lib.watchlist, "var(--c-watchlist)"],
            ["status.other", lib.other && lib.other > 0 ? lib.other : undefined, "var(--track)"],
          ] as Array<[string, number | undefined, string]>
        )
          .filter(([, v]) => v !== undefined)
          .map(([k, v, color]): [string, number, string] => [t(this.hass, k), v as number, color]);
    if (!statuses.length) return nothing;

    const list = this._cfg.library_style === "list";
    const total = statuses.reduce((sum, [, v]) => sum + v, 0);
    const bar = html`<div
      class="status-bar ${list ? "spaced" : ""}"
      style=${blendedBarStyle(statuses.map(([, v, color]) => ({ value: v, color })))}
      role="img"
      aria-label=${statuses.map(([label, v]) => `${label} ${v}`).join(", ")}
    >
    </div>`;

    return html`<div class="panel library">
      <div class="label" style="margin-bottom:${list ? 12 : 10}px">${t(this.hass, "library.title")}</div>
      ${bar}
      ${list
        ? html`<div class="stat-list">
            ${statuses.map(
              ([label, v, color]) => html`<div class="stat-row">
                <span class="stat-dot" style="background:${color}"></span>
                <span class="stat-name">${label}</span>
                <b class="stat-count">${fmtNumber(v, lang)}</b>
                <span class="stat-pct">${total ? Math.round((v / total) * 100) : 0}%</span>
              </div>`,
            )}
          </div>`
        : html`<div class="status-legend">
            ${statuses.map(
              ([label, v, color]) =>
                html`<span><span class="swatch sm" style="background:${color}"></span>${label} · ${fmtNumber(v, lang)}</span>`,
            )}
          </div>`}
    </div>`;
  }

  // ------------------------------------------------------------ streak

  private _timeZone(): string | undefined {
    return this.hass.locale?.time_zone === "server" ? this.hass.config?.time_zone : undefined;
  }

  private _hour12(): boolean | undefined {
    const format = this.hass.locale?.time_format;
    return format === "12" ? true : format === "24" ? false : undefined;
  }

  private _streak(m: Model): TemplateResult {
    const lang = languageOf(this.hass);
    const streak = m.streak!;
    const unit = tn(this.hass, "unit.day", streak.current);
    const dots = streakDots({ now: new Date(), lastWatchedIso: m.last?.iso, current: streak.current, timeZone: this._timeZone(), lang });
    const foot =
      streak.current === 0
        ? t(this.hass, "streak.none")
        : [
            t(this.hass, "streak.longest", {
              n: streak.longest,
              unit: tn(this.hass, "unit.day", streak.longest),
            }),
            dots.stillTimeToday ? t(this.hass, "streak.still_time") : "",
          ]
            .filter(Boolean)
            .join(" · ");

    return html`<div class="panel streak">
      <div class="label">${t(this.hass, "streak.title")}</div>
      <div class="metric">${fmtNumber(streak.current, lang)} <span class="unit">${unit}</span></div>
      <div class="dots" role="img" aria-label="${streak.current} ${unit}">
        ${dots.days.map(
          (d) =>
            html`<div class="dot-col ${d.today ? "today" : ""}">
              <span class="dot ${d.filled ? "filled" : "open"} ${d.today ? "today" : ""}"></span>${d.label}
            </div>`,
        )}
      </div>
      <div class="streak-foot">${foot}</div>
    </div>`;
  }

  private _average(m: Model): TemplateResult | typeof nothing {
    const a = m.average;
    if (!a) return nothing;
    const lang = languageOf(this.hass);
    let value: TemplateResult;
    if (a.hours !== undefined) {
      value = html`${fmtNumber(a.hours, lang, 1)} <span class="unit">${t(this.hass, "unit.h")}</span>`;
    } else if (a.itemsPerWeek !== undefined) {
      value = html`${fmtNumber(a.itemsPerWeek, lang, 1)} <span class="unit">${t(this.hass, "avg.items_unit")}</span>`;
    } else {
      return nothing;
    }
    const pct = a.changePct;
    const trend =
      pct === null || pct === undefined
        ? nothing
        : html`<div class="trend ${pct > 0 ? "up" : pct < 0 ? "down" : ""}">
            ${pct > 0 ? "▲" : pct < 0 ? "▼" : "–"} ${Math.abs(pct)}% ${t(this.hass, "avg.vs_previous")}
          </div>`;
    return html`<div class="panel average">
      <div class="label">${t(this.hass, "avg.title")}</div>
      <div class="metric" title=${a.estimated && a.hours !== undefined ? t(this.hass, "avg.estimated") : ""}>
        ${a.hours !== undefined && a.estimated ? html`<span class="approx">~</span>` : nothing}${value}
      </div>
      <div class="avg-mid">
        ${a.hours !== undefined && a.itemsPerWeek !== undefined
          ? html`<div class="avg-items">
              ${tn(this.hass, "avg.items_line", Math.round(a.itemsPerWeek * 10) / 10, {
                n: fmtNumber(a.itemsPerWeek, lang, 1),
              })}
            </div>`
          : nothing}
      </div>
      ${this._spark(a)} ${trend}
    </div>`;
  }

  /** The viewings of the last weeks as a small line, the current week last. */
  private _spark(a: Average): TemplateResult | typeof nothing {
    const weekly = a.weekly;
    if (!weekly || weekly.length < 4 || weekly.every((n) => n === 0)) return nothing;
    const w = 120;
    const h = 28;
    const pts = sparkPoints(weekly, w, h);
    const line = pts.map(([x, y]) => `${x},${y}`).join(" ");
    const last = pts[pts.length - 1];
    const label = tn(this.hass, "avg.spark", weekly.length, { n: weekly.length });
    // The line stretches to the panel's width (preserveAspectRatio none) and keeps its thickness; the end
    // point is a small round element placed over it, so it stays round however wide the line gets.
    return html`<div class="spark-wrap">
      <svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label=${label}>
        <title>${label}</title>
        <polyline points=${line} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      </svg>
      <span class="spark-end" style=${styleMap({ left: `${(last[0] / w) * 100}%`, top: `${(last[1] / h) * 100}%` })}></span>
    </div>`;
  }

  private _last7(m: Model): TemplateResult | typeof nothing {
    const w = m.last7;
    if (!w) return nothing;
    const lang = languageOf(this.hass);
    const today = isoDay(new Date(), this._timeZone());
    const totals = w.days.map((d) => d.episodes + d.movies);
    const max = Math.max(1, ...totals);
    const SLOT = 84;
    const busiest = w.busiest ? weekdayName(w.busiest.date, lang, "long") : undefined;
    const aria = `${t(this.hass, "days7.episodes")} ${w.episodes}, ${t(this.hass, "days7.movies")} ${w.movies}`;

    return html`<div class="panel last7">
      <div class="panel-head">
        <span class="label">${t(this.hass, "days7.title")}</span>
        ${busiest ? html`<span class="badge accent">${t(this.hass, "days7.busiest", { day: busiest })}</span>` : nothing}
      </div>
      <div class="bars" role="img" aria-label=${aria}>
        ${w.days.map((d, i) => {
          const total = totals[i];
          const height = total === 0 ? 3 : Math.max(8, Math.round((total / max) * SLOT));
          return html`<div class="day ${d.date === today ? "today" : ""}">
            <div class="slot">
              ${total > 0 ? html`<span class="day-count">${fmtNumber(total, lang)}</span>` : nothing}
              <div class="bar ${total === 0 ? "empty" : ""}" style="height:${height}px">
                ${d.movies ? html`<span class="seg movies" style="flex:${d.movies} 1 0"></span>` : nothing}
                ${d.episodes ? html`<span class="seg shows" style="flex:${d.episodes} 1 0"></span>` : nothing}
              </div>
            </div>
            <span class="day-label">${weekdayName(d.date, lang, "narrow")}</span>
          </div>`;
        })}
      </div>
      <div class="legend-row">
        <span><span class="swatch" style="background:var(--c-shows)"></span>${t(this.hass, "days7.episodes")} <b>${fmtNumber(w.episodes, lang)}</b></span>
        <span><span class="swatch" style="background:var(--c-movies)"></span>${t(this.hass, "days7.movies")} <b>${fmtNumber(w.movies, lang)}</b></span>
      </div>
      ${w.episodes + w.movies === 0 ? html`<div class="empty">${t(this.hass, "days7.none")}</div>` : nothing}
    </div>`;
  }

  // -------------------------------------------------------- watch time

  private _watchTime(m: Model): TemplateResult | typeof nothing {
    const lang = languageOf(this.hass);
    const fmt = this._cfg.duration_format;
    const cats = [
      { key: "library.shows", minutes: m.minutes.shows, color: "var(--c-shows)" },
      { key: "library.movies", minutes: m.minutes.movies, color: "var(--c-movies)" },
      { key: "library.anime", minutes: m.minutes.anime, color: "var(--c-anime)" },
      // games only when there is time played, so an account without games sees no empty row
      { key: "hero.games", minutes: m.minutes.games && m.minutes.games > 0 ? m.minutes.games : undefined, color: "var(--c-games)" },
    ].filter((x) => x.minutes !== undefined) as Array<{ key: string; minutes: number; color: string }>;
    if (!cats.length) return nothing;
    const pct = shares(cats.map((x) => x.minutes));

    const list = this._cfg.watch_time_style === "list";
    return html`<div class="panel">
      <div class="label" style="margin-bottom:${list ? 12 : 8}px">${t(this.hass, "watch.title")}</div>
      <div
        class="stack ${list ? "spaced" : ""}"
        style=${blendedBarStyle(cats.map((x) => ({ value: x.minutes, color: x.color })))}
        role="img"
        aria-label=${cats.map((x, i) => `${t(this.hass, x.key)} ${pct[i]}%`).join(", ")}
      >
      </div>
      ${list
        ? html`<div class="stat-list">
            ${cats.map(
              (x, i) => html`<div class="stat-row">
                <span class="stat-dot" style="background:${x.color}"></span>
                <span class="stat-name">${t(this.hass, x.key)}</span>
                <b class="stat-count">${durationText(x.minutes, fmt, lang)}</b>
                <span class="stat-pct">${pct[i]}%</span>
              </div>`,
            )}
          </div>`
        : html`<div class="watch-cols ${cats.length === 4 ? "four" : ""}">
            ${cats.map(
              (x, i) =>
                html`<div class="watch-col">
                  <div class="row"><span class="swatch" style="background:${x.color}"></span>${t(this.hass, x.key)} · ${pct[i]}%</div>
                  <div class="value">${durationText(x.minutes, fmt, lang)}</div>
                </div>`,
            )}
          </div>`}
    </div>`;
  }

  // ---------------------------------------------------- still to finish

  private _finish(m: Model): TemplateResult | typeof nothing {
    const f = m.finish;
    if (!f) return nothing;
    const lang = languageOf(this.hass);
    const fmt = this._cfg.duration_format;
    const many = (key: string, n: number) => tn(this.hass, key, n, { n: fmtNumber(n, lang) });
    const timeOf = (minutes?: number) => (minutes === undefined ? "" : durationText(minutes, fmt, lang));

    const rows = [
      { key: "finish.movies", group: f.movies, color: "var(--c-movies)" },
      { key: "finish.shows", group: f.shows, color: "var(--c-shows)" },
      { key: "finish.anime", group: f.anime, color: "var(--c-anime)" },
    ].filter((r) => r.group.count > 0);

    const total = f.minutes;
    return html`<div class="panel finish">
      <div class="label">${t(this.hass, "finish.title")}</div>
      ${rows.length
        ? html`${total !== undefined && total > 0
              ? html`<div class="big finish-big ${fmt === "months" ? "short" : ""}">
                    ${durationParts(total, fmt, lang).map(
                      (p, i) =>
                        html`<span class="part"
                            ><span class="num ${i > 0 ? "second" : ""}">${p.value}</span>
                            <span class="unit">${fmt === "months" ? p.short : tn(this.hass, p.unit, p.n)}</span></span
                          >
                        `,
                    )}
                  </div>`
              : nothing}
            ${this._pace(m)}
            <div class="finish-rows">
              ${rows.map((r) => {
                const g = r.group;
                return html`<div class="finish-row">
                  <div class="finish-name">${many(r.key, g.count)}</div>
                  ${g.minutes !== undefined && g.minutes > 0
                    ? html`<span class="finish-time" style="color:${r.color}">${timeOf(g.minutes)}</span>`
                    : nothing}
                </div>`;
              })}
            </div>`
        : html`<div class="empty">${t(this.hass, "finish.none")}</div>`}
    </div>`;
  }

  /** "About 12 weeks at your current pace": the time left against the average hours per week. */
  private _pace(m: Model): TemplateResult | typeof nothing {
    const p = pace(m.finish?.minutes, m.average?.hours);
    if (!p) return nothing;
    const lang = languageOf(this.hass);
    return html`<div class="finish-pace">${tn(this.hass, `finish.pace_${p.unit}`, p.n, { n: fmtNumber(p.n, lang, Number.isInteger(p.n) ? 0 : 1) })}</div>`;
  }

  // ----------------------------------------------------------- next up

  private _poster(rawUrl: string | undefined, title: string, size: "lg" | "sm"): TemplateResult {
    const url = tmdbImage(rawUrl);
    const initial = (title.trim()[0] ?? "?").toUpperCase();
    // The initial sits underneath, so it shows when there's no poster or the image fails to load.
    return html`<div class="poster ${size}" aria-hidden="true">
      <span>${initial}</span>
      ${url
        ? html`<img
            src=${url}
            alt=""
            loading="lazy"
            referrerpolicy="no-referrer"
            @error=${(e: Event) => ((e.target as HTMLImageElement).style.display = "none")}
          />`
        : nothing}
    </div>`;
  }

  /** The catch-up show picked to replace the default next up, if it still has an episode to mark. */
  private _pickedShow(m: Model): CatchupShow | undefined {
    if (!this._selected) return undefined;
    const picked = m.catchup?.shows.find((x) => showKey(x) === this._selected && x.next);
    const defaultKey = m.next.kind === "item" ? showKey(m.next.item) : undefined;
    if (!picked || !this._cfg.show_next_up || showKey(picked) === defaultKey) {
      this._selected = undefined; // finished, hidden or already the default: go back to normal
      return undefined;
    }
    return picked;
  }

  private _selectShow(x: CatchupShow, defaultKey?: string): void {
    if (!x.next) return;
    const key = showKey(x);
    // Tapping the show the tile started with, or the one already shown, goes back to the default.
    this._selected = key === defaultKey || this._selected === key ? undefined : key;
    this._clearAction();
    this.requestUpdate();
    if (this._selected) {
      void this.updateComplete.then(() => {
        const tile = this.renderRoot.querySelector(".panel.next") as HTMLElement | null;
        tile?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
      });
    }
  }

  private _clearAction(): void {
    window.clearTimeout(this._actionTimer);
    this._actionState = "idle";
    this._actionError = "";
    this._actionTarget = "";
  }

  private _next(m: Model, posters: boolean): TemplateResult | typeof nothing {
    const picked = this._pickedShow(m);
    const nextUp = picked ? ({ kind: "item", item: picked.next! } as const) : m.next;
    if (nextUp.kind === "hidden") return nothing;
    if (nextUp.kind === "empty") {
      return html`<div class="panel next">
        <div class="label">${t(this.hass, "next.title")}</div>
        <div class="empty">${t(this.hass, "empty.nothing_up_next")}</div>
      </div>`;
    }
    const item = nextUp.item;
    const lang = languageOf(this.hass);
    const episode = item.season !== undefined && item.number !== undefined ? `S${item.season} E${item.number}` : "";
    const sub = [episode, item.episodeName].filter(Boolean).join(" · ");
    const aired = item.airedEpisodes;
    const watched = aired !== undefined && item.remaining !== undefined ? Math.max(0, aired - item.remaining) : undefined;
    const pct = aired && watched !== undefined ? Math.min(100, (watched / aired) * 100) : undefined;

    const backdrop = posters && this._cfg.show_backdrops ? tmdbImage(item.posterUrl) : undefined;
    return html`<div class="panel next ${posters ? "with-poster" : ""} ${backdrop ? "has-backdrop" : ""}">
      ${backdrop ? html`<div class="backdrop" aria-hidden="true" style=${styleMap({ backgroundImage: `url("${backdrop}")` })}></div>` : nothing}
      ${posters ? this._poster(item.posterUrl, item.title, "lg") : nothing}
      <div class="next-body">
        <div class="next-head">
          <span class="label">${t(this.hass, "next.title")}</span>
          ${item.isAnime ? html`<span class="badge">${t(this.hass, "badge.anime")}</span>` : nothing} ${this._badge(item)}
        </div>
        <div class="next-main">
          <div>
            <div class="next-title">
              <span>${item.title}</span>
              ${item.year ? html`<span class="year">${item.year}</span>` : nothing}
            </div>
            ${sub ? html`<div class="next-ep">${sub}</div>` : nothing}
          </div>
          ${this._actionButton(item)}
        </div>
        ${pct !== undefined
          ? html`<div class="progress" role="img" aria-label="${watched} / ${aired}"><span style="width:${clampPercent(pct)}%"></span></div>
              <div class="next-foot">
                <span>${t(this.hass, "next.progress", { watched: fmtNumber(watched!, lang), aired: fmtNumber(aired!, lang) })}</span>
                ${item.remaining !== undefined
                  ? html`<span>${t(this.hass, "next.remaining", { n: fmtNumber(item.remaining, lang) })}</span>`
                  : nothing}
              </div>`
          : nothing}
      </div>
    </div>`;
  }

  private _badge(item: ShowItem): TemplateResult | typeof nothing {
    if (!item.aired) return html`<span class="badge">${t(this.hass, "badge.not_aired")}</span>`;
    if (item.premiere) return html`<span class="badge accent">${t(this.hass, "badge.premiere")}</span>`;
    if (item.finale) return html`<span class="badge warn">${t(this.hass, "badge.finale")}</span>`;
    if (item.midFinale) return html`<span class="badge warn">${t(this.hass, "badge.mid_finale")}</span>`;
    return nothing;
  }

  // ------------------------------------------------------ mark watched

  private _canMarkWatched(item: ShowItem): boolean {
    return (
      this._cfg.show_actions &&
      !!this.hass.services?.[DOMAIN]?.mark_episode_watched &&
      item.aired &&
      item.season !== undefined &&
      item.number !== undefined &&
      (item.tmdbId !== undefined || !!item.refractId)
    );
  }

  private _actionButton(item: ShowItem): TemplateResult | typeof nothing {
    if (!this._canMarkWatched(item)) return nothing;
    const s = this._actionState;
    const icon = { idle: "mdi:check", confirm: "mdi:help-circle-outline", busy: "mdi:loading", done: "mdi:check-circle", error: "mdi:alert-circle-outline" }[s];
    const label = {
      idle: "next.mark",
      confirm: "next.confirm",
      busy: "next.busy",
      done: "next.done",
      error: "next.error",
    }[s];
    return html`<button class="action" data-state=${s} title=${this._actionError} @click=${() => this._markWatched(item)}>
      <ha-icon icon=${icon}></ha-icon>${t(this.hass, label)}
    </button>`;
  }

  private _resetActionLater(ms: number): void {
    window.clearTimeout(this._actionTimer);
    this._actionTimer = window.setTimeout(() => {
      this._actionState = "idle";
      this._actionError = "";
    }, ms);
  }

  private async _configEntryId(): Promise<string | undefined> {
    if (this._cfg.config_entry_id) return this._cfg.config_entry_id;
    const anchor = this._discovery().entities.next_up ?? this._cfg.entity;
    if (!anchor) return undefined;
    try {
      const entry = await this.hass.callWS<{ config_entry_id?: string }>({ type: "config/entity_registry/get", entity_id: anchor });
      return entry?.config_entry_id;
    } catch {
      return undefined; // non-admin users can't read the registry; the service works without it for a single account
    }
  }

  private async _markWatched(item: ShowItem): Promise<void> {
    if (this._actionState === "busy") return;
    const target = `${showKey(item)}:${item.season}:${item.number}`;
    if (this._cfg.confirm_actions && (this._actionState !== "confirm" || this._actionTarget !== target)) {
      this._actionTarget = target;
      this._actionState = "confirm";
      this._resetActionLater(3000);
      return;
    }
    window.clearTimeout(this._actionTimer);
    this._actionState = "busy";
    try {
      const data: Record<string, unknown> = { season: item.season, number: item.number };
      if (item.tmdbId !== undefined) data.tmdb_id = item.tmdbId;
      else data.refract_id = item.refractId;
      const entryId = await this._configEntryId();
      if (entryId) data.config_entry_id = entryId;
      await this.hass.callService(DOMAIN, "mark_episode_watched", data);
      this._actionState = "done";
      this._resetActionLater(2500);
    } catch (err) {
      this._actionError = err instanceof Error ? err.message : String(err);
      this._actionState = "error";
      this._resetActionLater(4000);
    }
  }

  // ----------------------------------------------------------- catch-up

  private _catchup(m: Model, posters: boolean): TemplateResult | typeof nothing {
    const c = m.catchup;
    if (!c) return nothing;
    const lang = languageOf(this.hass);
    const limit = this._cfg.queue_length;
    const expandable = c.shows.length > limit;
    const rows = this._catchupExpanded ? c.shows : c.shows.slice(0, limit);
    const max = Math.max(1, ...c.shows.map((x) => x.remaining));
    const defaultKey = m.next.kind === "item" ? showKey(m.next.item) : undefined;
    const about =
      c.minutes !== undefined && c.total > 0
        ? `, ${t(this.hass, "catchup.about", { time: durationText(c.minutes, this._cfg.duration_format, lang) })}`
        : "";

    return html`<div class="panel catchup">
      <div class="panel-head">
        <span class="label">${t(this.hass, "catchup.title")}</span>
      </div>
      ${c.total > 0
        ? html`<div class="catch-line">
            <span class="metric">${fmtNumber(c.total, lang)}</span>
            <span class="muted">${t(this.hass, "catchup.waiting")}${about}</span>
          </div>`
        : html`<div class="empty">${t(this.hass, "catchup.none")}</div>`}
      ${rows.map((x) => this._catchupRow(x, max, posters, lang, defaultKey))}
      ${expandable
        ? html`<button class="link" @click=${() => (this._catchupExpanded = !this._catchupExpanded)}>
            ${this._catchupExpanded
              ? t(this.hass, "catchup.show_less")
              : t(this.hass, "catchup.show_all", { n: fmtNumber(c.shows.length, lang) })}
          </button>`
        : nothing}
    </div>`;
  }

  private _catchupRow(x: CatchupShow, max: number, posters: boolean, lang: string, defaultKey?: string): TemplateResult {
    const key = showKey(x);
    // The bar shows how much of the aired episodes is watched, like the Next up bar, so it is never
    // full while episodes are waiting. Without the aired count it falls back to the size of the
    // backlog next to the biggest one.
    const known = x.aired !== undefined && x.aired > 0 && x.aired >= x.remaining;
    const share = known
      ? Math.round(((x.aired! - x.remaining) / x.aired!) * 1000) / 10
      : Math.round((x.remaining / max) * 1000) / 10;
    const progressLabel = known
      ? t(this.hass, "next.progress", { watched: fmtNumber(x.aired! - x.remaining, lang), aired: fmtNumber(x.aired!, lang) })
      : String(x.remaining);
    // The default show is already in the Next up tile, so it only becomes tappable (to go back to it)
    // while another show has taken over the tile.
    const pickable = this._cfg.show_next_up && !!x.next && (key !== defaultKey || this._selected !== undefined);
    const selected = pickable && this._selected === key;
    const body = html`${posters ? this._poster(x.posterUrl, x.title, "sm") : nothing}
      <span class="c-name" title=${x.title}>${x.title}</span>
      <div class="progress" role="img" aria-label=${progressLabel} title=${progressLabel}><span style=${styleMap({ width: `${clampPercent(share)}%` })}></span></div>
      <b class="c-count">${fmtNumber(x.remaining, lang)}</b>`;
    if (!pickable) return html`<div class="c-row">${body}</div>`;
    return html`<div
      class="c-row pickable ${selected ? "selected" : ""}"
      role="button"
      tabindex="0"
      aria-pressed=${selected ? "true" : "false"}
      title=${t(this.hass, "catchup.pick", { title: x.title })}
      @click=${() => this._selectShow(x, defaultKey)}
      @keydown=${(ev: KeyboardEvent) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this._selectShow(x, defaultKey);
        }
      }}
    >
      ${body}
    </div>`;
  }

  // ------------------------------------------------------------- airing

  private _togglePick(kind: PickKind): void {
    this._openPicks = this._openPicks.includes(kind) ? this._openPicks.filter((k) => k !== kind) : [...this._openPicks, kind];
  }

  private _topPicks(m: Model): TemplateResult | typeof nothing {
    const tp = m.topPicks;
    if (!tp) return nothing;
    const lang = languageOf(this.hass);
    // Full shows every tile; only the custom layout picks them (Compact doesn't show this section).
    const wanted = this._only || resolveLayout(this._config) === "custom" ? this._cfg.top_picks_items : [...PICK_KINDS];
    const tiles = wanted
      .filter((k, i, all) => (PICK_KINDS as readonly string[]).includes(k) && all.indexOf(k) === i)
      .map((kind) => ({ kind, picks: tp.picks[kind] ?? [] }))
      .filter((x): x is { kind: PickKind; picks: TopPick[] } => x.picks.length > 0);
    if (tiles.some((x) => x.kind === "country")) ensureFlagFont();
    // a non-breaking space keeps the "h" with its number
    const hours = (h: number) => `${fmtNumber(h, lang, h < 10 ? 1 : 0)}\u00a0h`;
    const initials = (name: string) =>
      name
        .split(/\s+/)
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();
    const countryName = (p: TopPick) => {
      try {
        return (p.code && regionName(lang, p.code)) || p.name;
      } catch {
        return p.name;
      }
    };
    const nameOf = (kind: PickKind, p: TopPick) => (kind === "country" ? countryName(p) : p.name);
    const subOf = (p: TopPick) =>
      tn(this.hass, "picks.sub", p.titles, { n: fmtNumber(p.titles, lang), time: hours(p.hours) });
    const avatar = (kind: PickKind, p: TopPick) => {
      if (kind === "country") {
        const f = flagEmoji(p.code);
        return f ? html`<span class="flag">${f}</span>` : html`<ha-icon icon="mdi:earth"></ha-icon>`;
      }
      if (kind === "decade") return html`<ha-icon icon="mdi:calendar-range"></ha-icon>`;
      if (kind === "genre") return html`<ha-icon icon="mdi:drama-masks"></ha-icon>`;
      return tmdbImage(p.photoUrl)
        ? html`<img src=${tmdbImage(p.photoUrl)} alt="" loading="lazy" referrerpolicy="no-referrer" />`
        : html`<span class="initials">${initials(p.name)}</span>`;
    };

    const tile = (kind: PickKind, picks: TopPick[]) => {
      const lead = picks[0];
      const rest = picks.slice(1, 3);
      const open = rest.length > 0 && this._openPicks.includes(kind);
      const label = t(this.hass, `picks.${kind}`);
      const chevron = rest.length
        ? html`<ha-icon class="pick-chevron" icon=${open ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon>`
        : nothing;
      const body = html`<span class="pick-avatar ${kind}">${avatar(kind, lead)}</span>
        <span class="pick-text">
          <span class="pick-label">${label}${chevron}</span>
          <b class="pick-name">${nameOf(kind, lead)}</b>
          <span class="pick-sub">${subOf(lead)}</span>
        </span>`;
      const hint = `${label}: ${nameOf(kind, lead)} · ${subOf(lead)}`;
      return html`<div class="pick-cell">
        ${rest.length
          ? html`<button
              class="pick"
              type="button"
              title=${hint}
              aria-expanded=${open ? "true" : "false"}
              aria-label="${hint}. ${t(this.hass, open ? "picks.less" : "picks.more")}"
              @click=${() => this._togglePick(kind)}
            >
              ${body}
            </button>`
          : html`<div class="pick" title=${hint}>${body}</div>`}
        ${open
          ? html`<ol class="pick-runners">
              ${rest.map(
                (p, i) => html`<li>
                  <span class="pick-rank">${i + 2}</span>
                  <span class="pick-avatar small ${kind}">${avatar(kind, p)}</span>
                  <span class="pick-text">
                    <b class="pick-name">${nameOf(kind, p)}</b>
                    <span class="pick-sub">${subOf(p)}</span>
                  </span>
                </li>`,
              )}
            </ol>`
          : nothing}
      </div>`;
    };

    const done = Math.max(0, tp.total - tp.pending);
    const percent = tp.total > 0 ? Math.round((done / tp.total) * 100) : 0;
    return html`<div class="panel picks">
      <div class="panel-head">
        <span class="label">${t(this.hass, "picks.title")}</span>
        ${tp.pending > 0 ? html`<span class="badge">${t(this.hass, "picks.building")}</span>` : nothing}
      </div>
      ${tiles.length
        ? html`<div class="picks-grid">${tiles.map(({ kind, picks }) => tile(kind, picks))}</div>`
        : html`<div class="empty">${t(this.hass, tp.pending > 0 ? "picks.waiting" : "picks.none")}</div>`}
      ${tp.pending > 0 && tp.total > 0
        ? html`<div
            class="picks-progress"
            role="progressbar"
            aria-label=${t(this.hass, "picks.progress_label")}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow=${percent}
          >
            <span style=${styleMap({ width: `${clampPercent(percent)}%` })}></span>
          </div>`
        : nothing}
      ${tp.total > 0
        ? html`<div class="picks-foot">
            ${tp.pending > 0
              ? t(this.hass, "picks.progress", { n: fmtNumber(done, lang), total: fmtNumber(tp.total, lang) })
              : t(this.hass, "picks.based_on", { n: fmtNumber(tp.titles, lang), total: fmtNumber(tp.total, lang) })}
            ·
            <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>
          </div>`
        : nothing}
    </div>`;
  }

  private _yearHeatmap(m: Model): TemplateResult | typeof nothing {
    const wrap = m.wrap;
    if (!wrap) return nothing;
    const lang = languageOf(this.hass);
    const DAY = 86_400_000;
    let todayIso: string;
    try {
      const tz = this.hass?.config?.time_zone;
      todayIso = new Date().toLocaleDateString("sv-SE", tz ? { timeZone: tz } : undefined);
    } catch {
      todayIso = new Date().toISOString().slice(0, 10);
    }
    const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
    const end = Date.parse(`${todayIso}T00:00:00Z`);
    const windowStart = end - 364 * DAY;
    const mondayIndex = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7;
    const start = windowStart - mondayIndex(windowStart) * DAY;
    const weeks = Math.floor((end - start) / (7 * DAY)) + 1;

    // the days of every month the wrap knows, by date
    const counts = new Map<string, number>();
    for (const month of wrap.months) month.days.forEach((n, i) => counts.set(`${month.month}-${String(i + 1).padStart(2, "0")}`, n));

    const cells: { date: string; n: number; future: boolean; inWindow: boolean }[] = [];
    let items = 0;
    let active = 0;
    let streak = 0;
    let best = 0;
    for (let w = 0; w < weeks; w++) {
      for (let r = 0; r < 7; r++) {
        const ms = start + (w * 7 + r) * DAY;
        const date = iso(ms);
        const future = ms > end;
        const inWindow = ms >= windowStart && !future;
        const n = inWindow ? (counts.get(date) ?? 0) : 0;
        cells.push({ date, n, future, inWindow });
        if (inWindow) {
          items += n;
          if (n > 0) {
            active += 1;
            streak += 1;
            best = Math.max(best, streak);
          } else {
            streak = 0;
          }
        }
      }
    }
    const max = Math.max(1, ...cells.map((c) => c.n));
    const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
    const dayLabel = (date: string) =>
      dateFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
    const monthShort = (date: string) => dateFormat(lang, { month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
    const weekdayNarrow = (row: number) =>
      dateFormat(lang, { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + row)));

    // a month name above the first week that starts in it, with room for the name
    const labels: { week: number; text: string }[] = [];
    let lastMonth = "";
    for (let w = 0; w < weeks; w++) {
      const first = cells[w * 7].date;
      const month = first.slice(0, 7);
      if (month !== lastMonth) {
        lastMonth = month;
        labels.push({ week: w, text: monthShort(first) });
      }
    }
    if (labels.length > 1 && labels[1].week - labels[0].week < 4) labels.shift();
    const head = html`<div class="panel-head"><span class="label">${t(this.hass, "heatmap.title")}</span></div>`;
    if (items === 0) return html`<div class="panel heatmap">${head}<div class="empty">${t(this.hass, "heatmap.none")}</div></div>`;
    const columns = `repeat(${weeks}, minmax(0, 1fr))`;
    return html`<div class="panel heatmap">
      ${head}
      <div class="hm-layout">
        <div class="hm-rows" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map((r) => html`<span>${r % 2 === 0 ? weekdayNarrow(r) : ""}</span>`)}</div>
        <div class="hm-main hm-scroll">
          <div class="hm-inner" style=${styleMap({ minWidth: `${weeks * 12}px` })}>
          <div class="hm-months" aria-hidden="true" style=${styleMap({ gridTemplateColumns: columns })}>
            ${labels.map((l) => html`<span style=${styleMap({ gridColumn: `${l.week + 1}`, gridRow: "1" })}>${l.text}</span>`)}
          </div>
          <div class="hm-grid" role="img" aria-label=${t(this.hass, "heatmap.title")} style=${styleMap({ gridTemplateColumns: columns })}>
            ${cells.map((c) =>
              c.future
                ? html`<span class="hm future"></span>`
                : html`<span class="hm l${level(c.n)} ${c.inWindow ? "" : "outside"}" title=${c.inWindow ? t(this.hass, "wrap.day", { day: dayLabel(c.date), n: fmtNumber(c.n, lang) }) : ""}></span>`,
            )}
          </div>
          </div>
        </div>
      </div>
      <div class="hm-legend" aria-hidden="true">
        <span>${t(this.hass, "heatmap.less")}</span>${[0, 1, 2, 3, 4].map((l) => html`<span class="hm l${l}"></span>`)}<span>${t(this.hass, "heatmap.more")}</span>
      </div>
      <div class="wrap-tiles">
        <div class="tile"><div class="value">${fmtNumber(items, lang)}</div><div class="muted">${t(this.hass, "heatmap.items")}</div></div>
        <div class="tile"><div class="value">${fmtNumber(active, lang)}</div><div class="muted">${t(this.hass, "wrap.active")}</div></div>
        <div class="tile"><div class="value">${fmtNumber(best, lang)} <span class="muted">${tn(this.hass, "unit.day", best)}</span></div><div class="muted">${t(this.hass, "wrap.streak")}</div></div>
      </div>
    </div>`;
  }

  /** Play time of a wrap period, when Refract has dated game sessions for it. */
  private _wrapGames(games: WrapGames | undefined): TemplateResult | typeof nothing {
    if (!games) return nothing;
    const lang = languageOf(this.hass);
    const hours = (minutes: number) => fmtNumber(minutes / 60, lang, minutes < 600 ? 1 : 0);
    return html`<div class="wrap-section">${t(this.hass, "wrap.games")}</div>
      <div class="wrap-tiles two">
        <div class="tile"><div class="value">${hours(games.minutes)}</div><div class="muted">${t(this.hass, "wrap.play_hours")}</div></div>
        <div class="tile"><div class="value">${fmtNumber(games.games, lang)}</div><div class="muted">${t(this.hass, "wrap.games_played")}</div></div>
      </div>
      ${games.top.length
        ? html`<div class="wrap-top">
            ${games.top.map(
              (g) => html`<div class="wrap-top-row slim">
                <span class="wrap-noposter"><ha-icon icon="mdi:gamepad-variant"></ha-icon></span>
                <span class="pick-text">
                  <b class="pick-name">${g.title}</b>
                  <span class="pick-sub">${t(this.hass, "wrap.hours_short", { n: hours(g.minutes) })}</span>
                </span>
              </div>`,
            )}
          </div>`
        : nothing}`;
  }

  /** The most episodes of one show on one day in a wrap period. */
  private _wrapBinge(binge: WrapBinge | undefined, dayName: (iso: string) => string): TemplateResult | typeof nothing {
    if (!binge) return nothing;
    const lang = languageOf(this.hass);
    return html`<div class="wrap-section">${t(this.hass, "wrap.binge")}</div>
      <div class="wrap-top">
        <div class="wrap-top-row slim">
          <span class="wrap-noposter"><ha-icon icon="mdi:fire"></ha-icon></span>
          <span class="pick-text">
            <b class="pick-name">${binge.title}</b>
            <span class="pick-sub">${tn(this.hass, "wrap.episodes_n", binge.count, { n: fmtNumber(binge.count, lang) })} · ${dayName(binge.day)}</span>
          </span>
        </div>
      </div>`;
  }

  private _monthlyWrap(m: Model): TemplateResult | typeof nothing {
    const wrap = m.wrap;
    if (!wrap) return nothing;
    if (this._wrapView === "year" && this._canShowYear(wrap.years)) return this._yearWrap(m, wrap.years);
    const lang = languageOf(this.hass);
    const months = wrap.months;
    const header = (right: TemplateResult | typeof nothing) =>
      html`<div class="panel-head"><span class="label">${t(this.hass, "wrap.title")}</span>${right}</div>`;
    if (months.length === 0) {
      return html`<div class="panel wrap">${header(nothing)}<div class="empty">${t(this.hass, "wrap.none")}</div></div>`;
    }
    const index = Math.max(0, this._wrapMonth ? months.findIndex((x) => x.month === this._wrapMonth) : 0);
    const cur = months[index];
    const [year, month] = cur.month.split("-").map(Number);
    const at = (y: number, mo: number, d = 1) => new Date(Date.UTC(y, mo - 1, d));
    const monthName = (y: number, mo: number) => {
      const text = dateFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(at(y, mo));
      return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
    };
    const dayName = (iso: string) => {
      const [y, mo, d] = iso.split("-").map(Number);
      return dateFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(at(y, mo, d));
    };
    const hoursOf = (minutes: number) => minutes / 60;
    const hoursText = (h: number) => fmtNumber(h, lang, h < 10 ? 1 : 0);
    const daysInMonth = cur.days.length;
    // the running month only has its first days: rates and totals count those
    const partial = !!cur.partial;
    const elapsed = partial ? Math.max(1, Math.min(daysInMonth, cur.elapsedDays ?? daysInMonth)) : daysInMonth;
    const soFar = partial ? t(this.hass, "wrap.day_of", { day: fmtNumber(elapsed, lang), total: fmtNumber(daysInMonth, lang) }) : "";
    const go = (to: number) => {
      this._wrapMonth = months[Math.max(0, Math.min(months.length - 1, to))].month;
    };

    // the month before this one, when it is in the list too
    const before = months[index + 1];
    const previousKey = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
    const prev = !partial && before && before.month === previousKey && before.minutes > 0 ? before : undefined;
    let change: string | undefined;
    if (prev) {
      const pct = Math.round(((cur.minutes - prev.minutes) / prev.minutes) * 100);
      change = `${pct > 0 ? "+" : pct < 0 ? "\u2212" : ""}${fmtNumber(Math.abs(pct), lang)}%`;
    }
    const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    let body: TemplateResult;
    if (this._wrapTab === "overview") {
      const hours = hoursOf(cur.minutes);
      body = html`<div class="wrap-hero">
          <span class="wrap-hours">${hoursText(hours)}</span>
          <span class="wrap-unit">${t(this.hass, "wrap.hours")}</span>
          ${change ? html`<span class="badge accent">${t(this.hass, "wrap.vs", { change, month: monthName(...(before!.month.split("-").map(Number) as [number, number])) })}</span>` : nothing}
        </div>
        <div class="wrap-tiles">
          ${[
            ["wrap.episodes", cur.episodes],
            ["wrap.movies", cur.movieTitles],
            ["wrap.shows", cur.showTitles],
            ["wrap.anime", cur.animeTitles],
          ].map(([key, value]) => html`<div class="tile"><div class="value">${fmtNumber(value as number, lang)}</div><div class="muted">${t(this.hass, key as string)}</div></div>`)}
        </div>
        ${this._cfg.wrap_style !== "tabs"
          ? html`<div class="wrap-tiles">
              <div class="tile"><div class="value">${fmtNumber(cur.items / elapsed, lang, 1)}</div><div class="muted">${t(this.hass, "wrap.items_day")}</div></div>
              <div class="tile"><div class="value">${fmtNumber(cur.weekendShare, lang)}%</div><div class="muted">${t(this.hass, "wrap.weekend")}</div></div>
              <div class="tile"><div class="value">${fmtNumber(cur.bestStreak, lang)} <span class="muted">${tn(this.hass, "unit.day", cur.bestStreak)}</span></div><div class="muted">${t(this.hass, "wrap.streak")}</div></div>
            </div>`
          : nothing}
        ${cur.estimated ? html`<div class="picks-foot">${t(this.hass, "wrap.estimated")}</div>` : nothing}
        ${this._wrapGames(cur.games)}`;
    } else if (this._wrapTab === "tastes") {
      const parts = [
        { key: "wrap.shows", n: cur.showTitles, color: "var(--c-shows)" },
        { key: "wrap.anime", n: cur.animeTitles, color: "var(--c-anime)" },
        { key: "wrap.movies", n: cur.movieTitles, color: "var(--c-movies)" },
      ].filter((x) => x.n > 0);
      const maxGenre = Math.max(1, ...cur.genres.map((g) => g.titles));
      body = html`<div class="wrap-section">${t(this.hass, "wrap.split")}</div>
        <div
          class="wrap-split"
          style=${blendedBarStyle(parts.map((x) => ({ value: x.n, color: x.color })))}
          role="img"
          aria-label=${parts.map((x) => `${t(this.hass, x.key)} ${pct(x.n, cur.titles)}%`).join(", ")}
        ></div>
        <div class="legend-row">
          ${parts.map((x) => html`<span><span class="swatch" style=${styleMap({ background: x.color })}></span>${t(this.hass, x.key)} · ${fmtNumber(pct(x.n, cur.titles), lang)}%</span>`)}
        </div>
        <div class="wrap-section">${t(this.hass, "wrap.genres")}</div>
        ${cur.genres.length
          ? html`<div class="wrap-genres">
              ${cur.genres.map(
                (g) => html`<div class="wrap-genre">
                  <span class="wrap-genre-name">${g.name}</span>
                  <span class="wrap-genre-bar"><span style=${styleMap({ width: `${clampPercent(Math.round((g.titles / maxGenre) * 100))}%` })}></span></span>
                  <b>${fmtNumber(g.titles, lang)}</b>
                </div>`,
              )}
            </div>`
          : html`<div class="empty">${t(this.hass, "wrap.genres_none")}</div>`}
        <div class="wrap-section">${t(this.hass, "wrap.discovery")}</div>
        <div class="wrap-tiles two">
          <div class="tile"><div class="value">${fmtNumber(pct(cur.firstWatch, cur.items), lang)}%</div><div class="muted">${t(this.hass, "wrap.first_watch")} · ${t(this.hass, "wrap.new", { n: fmtNumber(cur.firstWatch, lang) })}</div></div>
          <div class="tile"><div class="value">${fmtNumber(pct(cur.rewatch, cur.items), lang)}%</div><div class="muted">${t(this.hass, "wrap.rewatch")} · ${t(this.hass, "wrap.revisited", { n: fmtNumber(cur.rewatch, lang) })}</div></div>
        </div>`;
    } else if (this._wrapTab === "patterns") {
      const max = Math.max(1, ...cur.days);
      const perDay = (x: number) => fmtNumber(x / elapsed, lang, 1);
      body = html`<div class="wrap-tiles two">
          <div class="tile"><div class="value">${perDay(cur.items)}</div><div class="muted">${t(this.hass, "wrap.items_day")}</div></div>
          <div class="tile"><div class="value">${perDay(hoursOf(cur.minutes))}</div><div class="muted">${t(this.hass, "wrap.hours_day")}</div></div>
        </div>
        <div class="wrap-section">${t(this.hass, "wrap.daily")}</div>
        <div class="wrap-days" role="img" aria-label=${t(this.hass, "wrap.daily")}>
          ${cur.days.map((n, i) => {
            const iso = `${cur.month}-${String(i + 1).padStart(2, "0")}`;
            return html`<span
              class="wrap-day ${n === 0 ? "empty" : ""} ${i >= elapsed ? "future" : ""} ${iso === cur.busiest.day && n > 0 ? "peak" : ""}"
              style=${styleMap({ height: n === 0 ? "3px" : `${Math.max(8, Math.round((n / max) * 100))}%` })}
              title=${i >= elapsed ? "" : t(this.hass, "wrap.day", { day: dayName(iso), n: fmtNumber(n, lang) })}
            ></span>`;
          })}
        </div>
        <div class="wrap-axis"><span>1</span><span>${fmtNumber(daysInMonth, lang)}</span></div>
        ${cur.busiest.count > 0
          ? html`<div class="picks-foot">${tn(this.hass, "wrap.busiest", cur.busiest.count, { day: dayName(cur.busiest.day), n: fmtNumber(cur.busiest.count, lang) })}</div>`
          : nothing}
        <div class="wrap-tiles">
          <div class="tile"><div class="value">${fmtNumber(cur.weekendShare, lang)}%</div><div class="muted">${t(this.hass, "wrap.weekend")}</div></div>
          <div class="tile"><div class="value">${fmtNumber(cur.bestStreak, lang)} <span class="muted">${tn(this.hass, "unit.day", cur.bestStreak)}</span></div><div class="muted">${t(this.hass, "wrap.streak")}</div></div>
          <div class="tile"><div class="value">${t(this.hass, "wrap.active_value", { n: fmtNumber(cur.activeDays, lang), total: fmtNumber(elapsed, lang) })}</div><div class="muted">${t(this.hass, "wrap.active")}</div></div>
        </div>`;
    } else {
      const flag = (code: string) => flagEmoji(code) ?? "";
      const country = (code: string, name: string) => {
        try {
          return (code && regionName(lang, code)) || name;
        } catch {
          return name;
        }
      };
      if (cur.firsts?.some((f) => flagEmoji(f.code))) ensureFlagFont();
      body = html`<div class="wrap-section">${t(this.hass, "wrap.most_watched")}</div>
        <div class="wrap-top">
          ${cur.top.map(
            (x) => html`<div class="wrap-top-row">
              ${tmdbImage(x.poster) ? html`<img src=${tmdbImage(x.poster)} alt="" loading="lazy" referrerpolicy="no-referrer" />` : html`<span class="wrap-noposter"><ha-icon icon=${x.kind === "movie" ? "mdi:movie-open" : "mdi:television-play"}></ha-icon></span>`}
              <span class="pick-text">
                <b class="pick-name">${x.title}</b>
                <span class="pick-sub">${x.kind === "movie" ? (x.count > 1 ? t(this.hass, "wrap.plays", { n: fmtNumber(x.count, lang) }) : t(this.hass, "wrap.movie_once")) : tn(this.hass, "wrap.episodes_n", x.count, { n: fmtNumber(x.count, lang) })}</span>
              </span>
            </div>`,
          )}
        </div>
        ${this._wrapBinge(cur.binge, dayName)}
        <div class="wrap-section">${t(this.hass, "wrap.firsts")}</div>
        ${cur.firsts === undefined
          ? html`<div class="empty">${t(this.hass, "wrap.firsts_waiting")}</div>`
          : cur.firsts.length
            ? html`<div class="wrap-top">
                ${cur.firsts.map(
                  (f) => html`<div class="wrap-top-row">
                    <span class="pick-avatar small country"><span class="flag">${flag(f.code)}</span></span>
                    <span class="pick-text">
                      <span class="pick-label">${t(this.hass, "wrap.first_from", { country: country(f.code, f.name) })}</span>
                      <b class="pick-name">${f.title}</b>
                    </span>
                  </div>`,
                )}
              </div>`
            : html`<div class="empty">${t(this.hass, "wrap.firsts_none")}</div>`}`;
    }

    const nav = this._wrapNav({
      olderLabel: t(this.hass, "wrap.older"),
      newerLabel: t(this.hass, "wrap.newer"),
      canOlder: index < months.length - 1,
      canNewer: index > 0,
      older: () => go(index + 1),
      newer: () => go(index - 1),
      years: wrap.years,
    });

    // one sentence for each page, like the app's highlights
    let insight: string | undefined;
    if (this._wrapTab === "overview") {
      insight = tn(this.hass, "wrap.items", cur.items, { n: fmtNumber(cur.items, lang) }) + (partial ? ` · ${soFar}` : "");
    } else if (this._wrapTab === "tastes") {
      insight = cur.items ? t(this.hass, "wrap.insight_new", { pct: fmtNumber(pct(cur.firstWatch, cur.items), lang) }) : undefined;
    } else if (this._wrapTab === "patterns") {
      const perWeekday = new Array(7).fill(0);
      cur.days.forEach((n, i) => (perWeekday[new Date(Date.UTC(year, month - 1, i + 1)).getUTCDay()] += n));
      const top = perWeekday.indexOf(Math.max(...perWeekday));
      const weekday = dateFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 7 + top)));
      insight = cur.items ? t(this.hass, "wrap.insight_weekday", { weekday }) : undefined;
    } else if (cur.top[0]) {
      insight = t(this.hass, "wrap.insight_top", { title: cur.top[0].title });
    }

    return this._wrapFrame(m, {
      nav,
      partial,
      body,
      insight,
      heading: monthName(year, month),
      sub: tn(this.hass, "wrap.items", cur.items, { n: fmtNumber(cur.items, lang) }) + (partial ? ` · ${soFar}` : ""),
      titleKey: partial && this._wrapTab === "overview" ? "wrap.page.overview_partial" : `wrap.page.${this._wrapTab}`,
      headerKey: "wrap.title",
      backdrop: cur.top[0]?.poster,
    });
  }

  /** The yearly wrap: the same four pages as a month, for a calendar year, with the months as the chart. */
  private _yearWrap(m: Model, years: WrapYear[]): TemplateResult {
    const lang = languageOf(this.hass);
    const chosen = this._wrapYear !== undefined ? years.findIndex((y) => y.year === this._wrapYear) : -1;
    const index = chosen >= 0 ? chosen : Math.min(this._defaultYear(years), years.length - 1);
    const cur = years[index];
    const upper = (text: string) => text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
    const monthName = (mo: number, style: "long" | "short") =>
      upper(dateFormat(lang, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2024, mo - 1, 1))));
    const dayName = (iso: string) => {
      const [y, mo, d] = iso.split("-").map(Number);
      return dateFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, mo - 1, d)));
    };
    const hoursOf = (minutes: number) => minutes / 60;
    const hoursText = (h: number) => fmtNumber(h, lang, h < 10 ? 1 : 0);
    const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    const leap = (cur.year % 4 === 0 && cur.year % 100 !== 0) || cur.year % 400 === 0;
    const daysInYear = leap ? 366 : 365;
    // the running year only has its first days: rates and totals count those
    const partial = !!cur.partial;
    const elapsed = partial ? Math.max(1, Math.min(daysInYear, cur.elapsedDays ?? daysInYear)) : daysInYear;
    const lastMonth = partial ? new Date(Date.UTC(cur.year, 0, elapsed)).getUTCMonth() : 11;
    const soFar = partial ? t(this.hass, "wrap.day_of", { day: fmtNumber(elapsed, lang), total: fmtNumber(daysInYear, lang) }) : "";
    const go = (to: number) => {
      this._wrapYear = years[Math.max(0, Math.min(years.length - 1, to))].year;
    };

    // the year before this one, when it is in the list too
    const before = years[index + 1];
    const prev = !partial && before && before.year === cur.year - 1 && before.minutes > 0 ? before : undefined;
    let change: string | undefined;
    if (prev) {
      const delta = Math.round(((cur.minutes - prev.minutes) / prev.minutes) * 100);
      change = `${delta > 0 ? "+" : delta < 0 ? "\u2212" : ""}${fmtNumber(Math.abs(delta), lang)}%`;
    }
    const streakTile = html`<div class="tile"><div class="value">${fmtNumber(cur.bestStreak, lang)} <span class="muted">${tn(this.hass, "unit.day", cur.bestStreak)}</span></div><div class="muted">${t(this.hass, "wrap.streak")}</div></div>`;

    let body: TemplateResult;
    if (this._wrapTab === "overview") {
      body = html`<div class="wrap-hero">
          <span class="wrap-hours">${hoursText(hoursOf(cur.minutes))}</span>
          <span class="wrap-unit">${t(this.hass, "wrap.hours")}</span>
          ${change ? html`<span class="badge accent">${t(this.hass, "wrap.vs", { change, month: String(prev!.year) })}</span>` : nothing}
        </div>
        <div class="wrap-tiles">
          ${[
            ["wrap.episodes", cur.episodes],
            ["wrap.movies", cur.movieTitles],
            ["wrap.shows", cur.showTitles],
            ["wrap.anime", cur.animeTitles],
          ].map(([key, value]) => html`<div class="tile"><div class="value">${fmtNumber(value as number, lang)}</div><div class="muted">${t(this.hass, key as string)}</div></div>`)}
        </div>
        ${this._cfg.wrap_style !== "tabs"
          ? html`<div class="wrap-tiles">
              <div class="tile"><div class="value">${fmtNumber(cur.items / elapsed, lang, 1)}</div><div class="muted">${t(this.hass, "wrap.items_day")}</div></div>
              <div class="tile"><div class="value">${fmtNumber(cur.weekendShare, lang)}%</div><div class="muted">${t(this.hass, "wrap.weekend")}</div></div>
              ${streakTile}
            </div>`
          : nothing}
        ${cur.estimated ? html`<div class="picks-foot">${t(this.hass, "wrap.estimated")}</div>` : nothing}
        ${this._wrapGames(cur.games)}`;
    } else if (this._wrapTab === "tastes") {
      const parts = [
        { key: "wrap.shows", n: cur.showTitles, color: "var(--c-shows)" },
        { key: "wrap.anime", n: cur.animeTitles, color: "var(--c-anime)" },
        { key: "wrap.movies", n: cur.movieTitles, color: "var(--c-movies)" },
      ].filter((x) => x.n > 0);
      const maxGenre = Math.max(1, ...cur.genres.map((g) => g.titles));
      body = html`<div class="wrap-section">${t(this.hass, "wrap.split")}</div>
        <div
          class="wrap-split"
          style=${blendedBarStyle(parts.map((x) => ({ value: x.n, color: x.color })))}
          role="img"
          aria-label=${parts.map((x) => `${t(this.hass, x.key)} ${pct(x.n, cur.titles)}%`).join(", ")}
        ></div>
        <div class="legend-row">
          ${parts.map((x) => html`<span><span class="swatch" style=${styleMap({ background: x.color })}></span>${t(this.hass, x.key)} · ${fmtNumber(pct(x.n, cur.titles), lang)}%</span>`)}
        </div>
        <div class="wrap-section">${t(this.hass, "wrap.genres")}</div>
        ${cur.genres.length
          ? html`<div class="wrap-genres">
              ${cur.genres.map(
                (g) => html`<div class="wrap-genre">
                  <span class="wrap-genre-name">${g.name}</span>
                  <span class="wrap-genre-bar"><span style=${styleMap({ width: `${clampPercent(Math.round((g.titles / maxGenre) * 100))}%` })}></span></span>
                  <b>${fmtNumber(g.titles, lang)}</b>
                </div>`,
              )}
            </div>`
          : html`<div class="empty">${t(this.hass, "wrap.genres_none")}</div>`}
        <div class="wrap-section">${t(this.hass, "wrap.discovery")}</div>
        <div class="wrap-tiles two">
          <div class="tile"><div class="value">${fmtNumber(pct(cur.firstWatch, cur.items), lang)}%</div><div class="muted">${t(this.hass, "wrap.first_watch")} · ${t(this.hass, "wrap.new", { n: fmtNumber(cur.firstWatch, lang) })}</div></div>
          <div class="tile"><div class="value">${fmtNumber(pct(cur.rewatch, cur.items), lang)}%</div><div class="muted">${t(this.hass, "wrap.rewatch")} · ${t(this.hass, "wrap.revisited", { n: fmtNumber(cur.rewatch, lang) })}</div></div>
        </div>`;
    } else if (this._wrapTab === "patterns") {
      const max = Math.max(1, ...cur.months);
      const perDay = (x: number) => fmtNumber(x / elapsed, lang, 1);
      body = html`<div class="wrap-tiles two">
          <div class="tile"><div class="value">${perDay(cur.items)}</div><div class="muted">${t(this.hass, "wrap.items_day")}</div></div>
          <div class="tile"><div class="value">${perDay(hoursOf(cur.minutes))}</div><div class="muted">${t(this.hass, "wrap.hours_day")}</div></div>
        </div>
        <div class="wrap-section">${t(this.hass, "wrap.year.monthly")}</div>
        <div class="wrap-days wrap-months" role="img" aria-label=${t(this.hass, "wrap.year.monthly")}>
          ${cur.months.map(
            (n, i) => html`<span
              class="wrap-day ${n === 0 ? "empty" : ""} ${i > lastMonth ? "future" : ""} ${i + 1 === cur.busiestMonth.month && n > 0 ? "peak" : ""}"
              style=${styleMap({ height: n === 0 ? "3px" : `${Math.max(8, Math.round((n / max) * 100))}%` })}
              title=${i > lastMonth ? "" : t(this.hass, "wrap.day", { day: monthName(i + 1, "long"), n: fmtNumber(n, lang) })}
            ></span>`,
          )}
        </div>
        <div class="wrap-axis"><span>${monthName(1, "short")}</span><span>${monthName(12, "short")}</span></div>
        ${cur.busiestMonth.count > 0
          ? html`<div class="picks-foot">${t(this.hass, "wrap.year.busiest_month", { month: monthName(cur.busiestMonth.month, "long"), n: fmtNumber(cur.busiestMonth.count, lang) })}</div>`
          : nothing}
        ${cur.busiestDay.count > 0
          ? html`<div class="picks-foot">${tn(this.hass, "wrap.busiest", cur.busiestDay.count, { day: dayName(cur.busiestDay.day), n: fmtNumber(cur.busiestDay.count, lang) })}</div>`
          : nothing}
        <div class="wrap-tiles">
          <div class="tile"><div class="value">${fmtNumber(cur.weekendShare, lang)}%</div><div class="muted">${t(this.hass, "wrap.weekend")}</div></div>
          ${streakTile}
          <div class="tile"><div class="value">${t(this.hass, "wrap.active_value", { n: fmtNumber(cur.activeDays, lang), total: fmtNumber(elapsed, lang) })}</div><div class="muted">${t(this.hass, "wrap.active")}</div></div>
        </div>`;
    } else {
      body = html`<div class="wrap-section">${t(this.hass, "wrap.most_watched")}</div>
        <div class="wrap-top">
          ${cur.top.map(
            (x) => html`<div class="wrap-top-row">
              ${tmdbImage(x.poster) ? html`<img src=${tmdbImage(x.poster)} alt="" loading="lazy" referrerpolicy="no-referrer" />` : html`<span class="wrap-noposter"><ha-icon icon=${x.kind === "movie" ? "mdi:movie-open" : "mdi:television-play"}></ha-icon></span>`}
              <span class="pick-text">
                <b class="pick-name">${x.title}</b>
                <span class="pick-sub">${x.kind === "movie" ? (x.count > 1 ? t(this.hass, "wrap.plays", { n: fmtNumber(x.count, lang) }) : t(this.hass, "wrap.movie_once")) : tn(this.hass, "wrap.episodes_n", x.count, { n: fmtNumber(x.count, lang) })}</span>
              </span>
            </div>`,
          )}
        </div>
        ${this._wrapBinge(cur.binge, dayName)}`;
    }

    let insight: string | undefined;
    if (this._wrapTab === "overview") {
      insight = tn(this.hass, "wrap.items", cur.items, { n: fmtNumber(cur.items, lang) }) + (partial ? ` · ${soFar}` : "");
    } else if (this._wrapTab === "tastes") {
      insight = cur.items ? t(this.hass, "wrap.insight_new", { pct: fmtNumber(pct(cur.firstWatch, cur.items), lang) }) : undefined;
    } else if (this._wrapTab === "patterns") {
      insight = cur.items ? t(this.hass, "wrap.year.insight_month", { month: monthName(cur.busiestMonth.month, "long") }) : undefined;
    } else if (cur.top[0]) {
      insight = t(this.hass, "wrap.insight_top", { title: cur.top[0].title });
    }

    const nav = this._wrapNav({
      olderLabel: t(this.hass, "wrap.year.older"),
      newerLabel: t(this.hass, "wrap.year.newer"),
      canOlder: index < years.length - 1,
      canNewer: index > 0,
      older: () => go(index + 1),
      newer: () => go(index - 1),
      years,
    });
    return this._wrapFrame(m, {
      nav,
      partial,
      body,
      insight,
      heading: String(cur.year),
      sub: tn(this.hass, "wrap.items", cur.items, { n: fmtNumber(cur.items, lang) }) + (partial ? ` · ${soFar}` : ""),
      titleKey:
        this._wrapTab === "overview"
          ? partial
            ? "wrap.page.year_overview_partial"
            : "wrap.page.year_overview"
          : this._wrapTab === "patterns"
            ? "wrap.page.year_patterns"
            : `wrap.page.${this._wrapTab}`,
      headerKey: "wrap.year.title",
      backdrop: cur.top[0]?.poster,
    });
  }

  /** The arrows (and, when there are yearly wraps to show, the Year / Months switch) in the wrap's corner. */
  private _wrapNav(o: {
    olderLabel: string;
    newerLabel: string;
    canOlder: boolean;
    canNewer: boolean;
    older: () => void;
    newer: () => void;
    years: WrapYear[] | undefined;
  }): TemplateResult {
    const inYear = this._wrapView === "year";
    const toggle =
      o.years && this._canShowYear(o.years)
        ? html`<button
            type="button"
            class="wrap-view"
            @click=${() => {
              this._wrapView = inYear ? "month" : "year";
              if (!inYear) this._wrapYear = undefined;
            }}
          >
            ${t(this.hass, inYear ? "wrap.view.months" : "wrap.view.year")}
          </button>`
        : nothing;
    return html`<span class="wrap-nav">
      ${toggle}
      <button type="button" class="wrap-arrow" aria-label=${o.olderLabel} ?disabled=${!o.canOlder} @click=${o.older}><ha-icon icon="mdi:chevron-left"></ha-icon></button>
      <button type="button" class="wrap-arrow" aria-label=${o.newerLabel} ?disabled=${!o.canNewer} @click=${o.newer}><ha-icon icon="mdi:chevron-right"></ha-icon></button>
    </span>`;
  }

  /** Whether the Year switch is offered: in December and January (the default), always, or never. */
  private _canShowYear(years: WrapYear[]): boolean {
    const mode = this._cfg.wrap_year;
    if (mode === "never" || years.length === 0) return false;
    if (mode === "always") return true;
    const month = Number(isoDay(new Date(), this._timeZone()).slice(5, 7));
    return month === 12 || month === 1;
  }

  /** The year to open on: the running year, or in January the year that just ended. */
  private _defaultYear(years: WrapYear[]): number {
    const month = Number(isoDay(new Date(), this._timeZone()).slice(5, 7));
    return month === 1 && years[0]?.partial && years[1] ? 1 : 0;
  }

  /** The frame around a wrap page: the app-style pages with a story bar, or the compact tabs. */
  private _wrapFrame(
    m: Model,
    o: {
      nav: TemplateResult;
      partial: boolean;
      body: TemplateResult;
      insight: string | undefined;
      heading: string;
      sub: string;
      titleKey: string;
      headerKey: string;
      backdrop: string | undefined;
      kicker?: TemplateResult;
    },
  ): TemplateResult {
    const { nav, partial, body, insight, heading, sub, titleKey, headerKey, backdrop } = o;
    const tabs = (["overview", "tastes", "patterns", "moments"] as const).map(
      (tab) => html`<button
        type="button"
        role="tab"
        class="wrap-tab ${this._wrapTab === tab ? "active" : ""}"
        aria-selected=${this._wrapTab === tab ? "true" : "false"}
        @click=${() => (this._wrapTab = tab)}
      >
        ${t(this.hass, `wrap.tab.${tab}`)}
      </button>`,
    );

    if (this._cfg.wrap_style !== "tabs") {
      const order = ["overview", "tastes", "patterns", "moments"] as const;
      const at = order.indexOf(this._wrapTab);
      const step = (delta: number) => {
        this._wrapTab = order[Math.max(0, Math.min(order.length - 1, at + delta))];
      };
      const label = (tab: string) => t(this.hass, `wrap.tab.${tab}`);
      return html`<div
        class="panel wrap wrap-pages page-${this._wrapTab} ${partial ? "partial" : ""}"
        tabindex="0"
        role="group"
        aria-label=${t(this.hass, headerKey)}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "ArrowRight") step(1);
          else if (e.key === "ArrowLeft") step(-1);
          else return;
          e.preventDefault();
        }}
        @pointerdown=${(e: PointerEvent) => (this._swipe = { x: e.clientX, y: e.clientY })}
        @pointercancel=${() => (this._swipe = undefined)}
        @pointerup=${(e: PointerEvent) => {
          const start = this._swipe;
          this._swipe = undefined;
          if (!start) return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.5) {
            this._swipedAt = Date.now();
            step(dx < 0 ? 1 : -1);
          }
        }}
      >
        ${this._wrapTab === "moments" && this._cfg.show_backdrops && tmdbImage(backdrop)
          ? html`<div class="wrap-backdrop" aria-hidden="true" style=${styleMap({ backgroundImage: `url("${tmdbImage(backdrop)}")` })}></div>`
          : nothing}
        <div class="wrap-progress">
          ${order.map(
            (tab, i) => html`<button
              type="button"
              class="wrap-seg ${i <= at ? "done" : ""}"
              aria-label=${label(tab)}
              aria-current=${i === at ? "page" : "false"}
              @click=${() => (this._wrapTab = tab)}
            ></button>`,
          )}
        </div>
        <div class="wrap-brand">
          <span class="wrap-brand-name"><ha-icon icon="mdi:chart-donut"></ha-icon>${m.accountMain}</span>
          ${m.accountSub ? html`<span class="wrap-brand-user">@${m.accountSub}</span>` : nothing}
        </div>
        <div class="wrap-kicker-row"><span class="wrap-kicker">${heading}${partial ? html` <span class="wrap-sofar">${t(this.hass, "wrap.so_far")}</span>` : nothing}</span>${nav}</div>
        <div class="wrap-title">${t(this.hass, titleKey)}</div>
        ${insight ? html`<div class="wrap-insight"><ha-icon icon="mdi:shimmer"></ha-icon><span>${insight}</span></div>` : nothing}
        <div class="wrap-body">${body}</div>
        <button type="button" class="wrap-tap prev" tabindex="-1" aria-label=${t(this.hass, "wrap.prev_page")} ?hidden=${at === 0} @click=${() => Date.now() - this._swipedAt > 400 && step(-1)}></button>
        <button type="button" class="wrap-tap next" tabindex="-1" aria-label=${t(this.hass, "wrap.next_page")} ?hidden=${at === order.length - 1} @click=${() => Date.now() - this._swipedAt > 400 && step(1)}></button>
      </div>`;
    }

    return html`<div class="panel wrap">
      <div class="panel-head"><span class="label">${t(this.hass, headerKey)}</span>${nav}</div>
      <div class="wrap-month">${heading}${partial ? html` <span class="badge accent">${t(this.hass, "wrap.so_far")}</span>` : nothing}</div>
      <div class="muted">${sub}</div>
      <div class="wrap-tabs" role="tablist">${tabs}</div>
      ${body}
    </div>`;
  }

  private _airing(m: Model): TemplateResult | typeof nothing {
    const items = m.airing;
    if (!items) return nothing;
    const lang = languageOf(this.hass);
    const today = isoDay(new Date(), this._timeZone());
    const limit = this._cfg.airing_length;
    const expandable = items.length > limit;
    const rows = this._airingExpanded ? items : items.slice(0, limit);

    return html`<div class="panel airing">
      <div class="panel-head"><span class="label">${t(this.hass, "airing.title")}</span></div>
      ${rows.length
        ? rows.map((x) => {
            const ep = x.season !== undefined && x.number !== undefined ? `S${x.season} · E${x.number}` : "";
            const time = x.airAt ? timeOfDay(x.airAt, lang, this._timeZone(), this._hour12()) : undefined;
            return html`<div class="a-row">
              <span class="a-day ${x.date === today ? "today" : ""}">${x.date === today ? t(this.hass, "airing.today") : weekdayName(x.date, lang, "short")}</span>
              <span class="swatch" style="background:${x.isAnime ? "var(--c-anime)" : "var(--c-shows)"}"></span>
              <span class="a-name"><b>${x.show}</b>${ep ? html` <span class="muted">${ep}</span>` : nothing}</span>
              ${x.premiere
                ? html`<span class="badge accent">${t(this.hass, "badge.premiere")}</span>`
                : x.finale
                  ? html`<span class="badge warn">${t(this.hass, "badge.finale")}</span>`
                  : nothing}
              ${time ? html`<span class="a-time">${time}</span>` : nothing}
            </div>`;
          })
        : html`<div class="empty">${t(this.hass, "airing.none")}</div>`}
      ${expandable
        ? html`<button class="link" @click=${() => (this._airingExpanded = !this._airingExpanded)}>
            ${this._airingExpanded
              ? t(this.hass, "airing.show_less")
              : t(this.hass, "airing.show_all", { n: fmtNumber(items.length, lang) })}
          </button>`
        : nothing}
    </div>`;
  }

  /** "Upcoming movies" (watchlist, release days from TMDB) or "Upcoming games" (planned, from the calendar). */
  private _upcoming(kind: "movies" | "games", items: UpcomingItem[] | undefined): TemplateResult | typeof nothing {
    if (!items) return nothing;
    const lang = languageOf(this.hass);
    const today = isoDay(new Date(), this._timeZone());
    const limit = this._cfg.upcoming_length;
    const expanded = !!this._upcomingExpanded[kind];
    // a release that has passed since the last update (the card stayed open overnight) is left out
    const ahead = items.filter((x) => !(daysBetween(today, x.date) < 0));
    const rows = expanded ? ahead : ahead.slice(0, limit);
    const showImages = this._cfg.show_posters;
    const icon = kind === "movies" ? "mdi:movie-open-outline" : "mdi:gamepad-variant-outline";
    const day = dateFormat(lang, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

    return html`<div class="panel upcoming ${kind}">
      <div class="panel-head">
        <span class="label">${t(this.hass, `upcoming.${kind}`)}</span>
        ${ahead.length ? html`<span class="u-count">${t(this.hass, "upcoming.count", { n: fmtNumber(ahead.length, lang) })}</span>` : nothing}
      </div>
      ${rows.length
        ? html`<div class="u-list">
            ${rows.map((x) => {
              const days = daysBetween(today, x.date);
              const soon = days >= 0 && days <= 7;
              const when = days === 0 ? t(this.hass, "upcoming.out_today") : countdown(days, lang);
              const image = showImages ? (kind === "movies" ? tmdbImage(x.image) : steamImage(x.image)) : undefined;
              const sub = [day.format(new Date(`${x.date}T00:00:00Z`)), x.kind ? t(this.hass, `upcoming.${x.kind}`) : ""].filter(Boolean).join(" · ");
              return html`<div class="u-row ${soon ? "soon" : ""}">
                <div class="u-cover" aria-hidden="true">
                  <ha-icon .icon=${icon}></ha-icon>
                  ${image
                    ? html`<img
                        src=${image}
                        alt=""
                        loading="lazy"
                        referrerpolicy="no-referrer"
                        @error=${(e: Event) => ((e.target as HTMLImageElement).style.display = "none")}
                      />`
                    : nothing}
                </div>
                <div class="u-text">
                  <div class="u-title">${x.title}</div>
                  <div class="u-sub">${sub}</div>
                </div>
                <span class="u-when">${when}</span>
              </div>`;
            })}
          </div>`
        : html`<div class="empty">${t(this.hass, `upcoming.${kind}_none`)}</div>`}
      ${ahead.length > limit
        ? html`<button class="link" @click=${() => (this._upcomingExpanded = { ...this._upcomingExpanded, [kind]: !expanded })}>
            ${expanded ? t(this.hass, "airing.show_less") : t(this.hass, "airing.show_all", { n: fmtNumber(ahead.length, lang) })}
          </button>`
        : nothing}
    </div>`;
  }
}

// ------------------------------------------------------------- upcoming
declare global {
  interface HTMLElementTagNameMap {
    "refract-stats-card": RefractStatsCard;
  }
}
