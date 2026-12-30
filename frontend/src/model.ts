import { steamImage, tmdbImage } from "./safe";
import type { RefractKey } from "./const";
import { accountName, splitAccountName, type Discovery } from "./discovery";
import { isUsable, parseNum } from "./format";
import { PICK_KINDS, type HomeAssistant, type PickKind, type RefractCardConfig } from "./types";

export interface ShowItem {
  title: string;
  year?: number;
  isAnime: boolean;
  status?: string;
  season?: number;
  number?: number;
  episodeName?: string;
  aired: boolean;
  premiere: boolean;
  finale: boolean;
  midFinale: boolean;
  airedEpisodes?: number;
  remaining?: number;
  refractId?: string;
  tmdbId?: number;
  posterUrl?: string;
}

/** Identifies a show across sensors: TMDB id first, then Refract id, then the title. */
export function showKey(x: { tmdbId?: number; refractId?: string; title: string }): string {
  if (x.tmdbId !== undefined) return `tmdb:${x.tmdbId}`;
  if (x.refractId) return `refract:${x.refractId}`;
  return `title:${x.title.toLowerCase()}`;
}

export type NextUp = { kind: "hidden" } | { kind: "empty" } | { kind: "item"; item: ShowItem };

export interface DayCount {
  date: string;
  episodes: number;
  movies: number;
}
export interface Last7 {
  days: DayCount[];
  episodes: number;
  movies: number;
  busiest?: { date: string; count: number };
}
export interface Average {
  hours?: number;
  itemsPerWeek?: number;
  changePct?: number | null;
  estimated: boolean;
  /** Viewings in each of the last weeks, oldest first, the newest being the 7 days ending today. */
  weekly?: number[];
}
export interface CatchupShow {
  title: string;
  year?: number;
  remaining: number;
  /** Episodes aired so far, when known: the bar shows how many of them are watched. */
  aired?: number;
  isAnime: boolean;
  tmdbId?: number;
  refractId?: string;
  posterUrl?: string;
  /** The next episode of this show, when the integration provides it. Lets the card mark it watched. */
  next?: ShowItem;
}
export interface FinishGroup {
  count: number;
  minutes?: number;
  /** Episodes left to watch; absent for movies. */
  episodes?: number;
  notStarted?: number;
  started?: number;
  /** Shows Refract gave no episode count for: counted, but not part of the episodes or the time. */
  unknown?: number;
}
export interface Finish {
  minutes?: number;
  movies: FinishGroup;
  shows: FinishGroup;
  anime: FinishGroup;
  estimated: boolean;
  unknownShows: number;
}
export interface Catchup {
  total: number;
  minutes?: number;
  showCount: number;
  shows: CatchupShow[];
}
export interface AiringItem {
  date: string;
  show: string;
  season?: number;
  number?: number;
  title?: string;
  isAnime: boolean;
  premiere: boolean;
  finale: boolean;
  /** ISO instant, only when Refract knows the exact time. */
  airAt?: string;
}

/** A movie or game still to come out. */
export interface UpcomingItem {
  title: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** Movies: whether the release is in theaters or digital, when known. */
  kind?: "theatrical" | "digital";
  /** A checked poster (TMDB) or cover (Steam) address. */
  image?: string;
}

/** One entry of a "most watched" ranking. */
export interface TopPick {
  name: string;
  hours: number;
  titles: number;
  /** Profile photo of a person. */
  photoUrl?: string;
  /** ISO 3166 country code. */
  code?: string;
  decade?: number;
}
export interface TopPicks {
  /** Titles the figures are based on, of `total` watched titles. */
  titles: number;
  total: number;
  /** Titles still waiting for their details from TMDB. */
  pending: number;
  /** Best first. */
  picks: Partial<Record<PickKind, TopPick[]>>;
}

/** Play time of a wrap's period, from Refract's dated game sessions. */
export interface WrapGames {
  minutes: number;
  sessions: number;
  /** Different games played. */
  games: number;
  /** Most played first. */
  top: { title: string; minutes: number }[];
}
/** Most episodes of one show on one day. */
export interface WrapBinge {
  title: string;
  anime: boolean;
  count: number;
  day: string;
}

/** One completed month of the monthly wrap. */
export interface WrapMonth {
  /** `YYYY-MM`. */
  month: string;
  items: number;
  episodes: number;
  movies: number;
  /** Different titles watched. */
  titles: number;
  showTitles: number;
  animeTitles: number;
  movieTitles: number;
  minutes: number;
  /** Some runtimes are estimates. */
  estimated: boolean;
  /** Items watched on each day of the month. */
  days: number[];
  activeDays: number;
  /** Share of the items watched on a Saturday or Sunday, in percent. */
  weekendShare: number;
  bestStreak: number;
  busiest: { day: string; count: number };
  firstWatch: number;
  rewatch: number;
  top: { title: string; kind: "show" | "movie"; anime: boolean; count: number; poster?: string }[];
  genres: { name: string; titles: number }[];
  /** The running month: only the days up to `elapsedDays` have happened. */
  partial?: boolean;
  elapsedDays?: number;
  /** Countries first seen this month; undefined until every title has its TMDB details. */
  firsts?: { code: string; name: string; title: string }[];
  games?: WrapGames;
  binge?: WrapBinge;
}
/** A calendar year of the wrap: the amounts of a month plus the 12 months, the busiest month and the streak. */
export interface WrapYear {
  year: number;
  items: number;
  episodes: number;
  movies: number;
  titles: number;
  showTitles: number;
  animeTitles: number;
  movieTitles: number;
  minutes: number;
  estimated: boolean;
  /** Items watched in each month, January first. */
  months: number[];
  activeDays: number;
  weekendShare: number;
  bestStreak: number;
  busiestDay: { day: string; count: number };
  busiestMonth: { month: number; count: number };
  firstWatch: number;
  rewatch: number;
  top: { title: string; kind: "show" | "movie"; anime: boolean; count: number; poster?: string }[];
  genres: { name: string; titles: number }[];
  /** The running year: only the days up to `elapsedDays` have happened. */
  partial?: boolean;
  elapsedDays?: number;
  games?: WrapGames;
  binge?: WrapBinge;
}
export interface Wrap {
  months: WrapMonth[];
  years: WrapYear[];
  /** Titles still waiting for their TMDB details. */
  pending: number;
  firstsReady: boolean;
}

export interface StatusCount {
  /** Normalised status key: completed, up_to_date, in_progress, planned, on_hold, dropped, or anything else Refract adds. */
  key: string;
  count: number;
}

export interface Model {
  found: boolean;
  /**
   * `unavailable`: every Refract sensor is unavailable (the integration can't reach Refract, or isn't
   * loaded); `waiting`: none has a value yet (right after a start); `ok` otherwise.
   */
  status: "ok" | "unavailable" | "waiting";
  accountMain: string;
  accountSub?: string;
  last?: { iso: string; title?: string; season?: number; episode?: number };
  /** `total` is Refract's own total; `games` is the time played, shown next to the kinds of watch time. */
  minutes: { total?: number; shows?: number; movies?: number; anime?: number; games?: number };
  library: {
    total?: number;
    movies?: number;
    shows?: number;
    anime?: number;
    completed?: number;
    inProgress?: number;
    upToDate?: number;
    watchlist?: number;
    other?: number;
    /** Every status with at least one title, when the integration reports them. */
    statuses?: StatusCount[];
  };
  moviesWatched?: number;
  /** TV and anime episodes together. */
  episodesWatched?: number;
  /** Different TV shows watched (anime not included). */
  showTitlesWatched?: number;
  /** Different anime watched. */
  animeTitlesWatched?: number;
  gamesPlayed?: number;
  streak?: { current: number; longest: number };
  next: NextUp;
  last7?: Last7;
  topPicks?: TopPicks;
  wrap?: Wrap;
  average?: Average;
  catchup?: Catchup;
  /** Movies and shows still to finish; undefined when the sensor doesn't exist. */
  finish?: Finish;
  /** undefined when the sensor doesn't exist; empty when nothing airs. */
  airing?: AiringItem[];
  /** undefined when the sensor doesn't exist (movies need a TMDB key); empty when nothing is coming. */
  upcomingMovies?: UpcomingItem[];
  upcomingGames?: UpcomingItem[];
  hasPosters: boolean;
}

const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** The `games` block of a wrap period, or undefined when there is none or it is unusable. */
function wrapGames(g: any): WrapGames | undefined {
  const minutes = num(g?.minutes);
  if (!g || typeof g !== "object" || minutes === undefined || minutes <= 0) return undefined;
  return {
    minutes,
    sessions: num(g.sessions) ?? 0,
    games: num(g.games) ?? 0,
    top: (Array.isArray(g.top) ? g.top : [])
      .filter((x: any) => typeof x?.title === "string" && num(x.minutes) !== undefined)
      .slice(0, 3)
      .map((x: any) => ({ title: x.title, minutes: x.minutes })),
  };
}

/** The `binge` of a wrap period: two or more episodes of one show on a real day. */
function wrapBinge(b: any): WrapBinge | undefined {
  const count = num(b?.count);
  if (typeof b?.title !== "string" || count === undefined || count < 2 || typeof b.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.day)) return undefined;
  return { title: b.title, anime: !!b.anime, count, day: b.day };
}
const sum = (values: Array<number | undefined>): number | undefined => {
  const defined = values.filter((v): v is number => v !== undefined);
  return defined.length ? defined.reduce((a, b) => a + b, 0) : undefined;
};

/** Parses the shape shared by `next_up` attributes and `shows_waiting.items[]`. */
export function parseShowItem(obj: any, fallbackTitle?: string): ShowItem | undefined {
  const show = obj?.show ?? {};
  const title: string | undefined = show.title ?? fallbackTitle;
  if (!title) return undefined;
  const ep = obj?.next_episode ?? {};
  return {
    title,
    year: num(show.year),
    isAnime: !!show.is_anime,
    status: typeof obj?.status === "string" ? obj.status : undefined,
    season: num(ep.season),
    number: num(ep.number),
    episodeName: typeof ep.name === "string" ? ep.name : undefined,
    aired: ep.aired !== false,
    premiere: !!ep.is_season_premiere,
    finale: !!ep.is_season_finale,
    midFinale: !!ep.is_mid_season_finale,
    airedEpisodes: num(obj?.aired_episodes),
    remaining: num(obj?.remaining_episodes),
    refractId: typeof show.ids?.refract === "string" ? show.ids.refract : undefined,
    tmdbId: num(show.ids?.tmdb),
    posterUrl: tmdbImage(obj?.poster_url),
  };
}

const STATUS_ORDER = ["completed", "up_to_date", "in_progress", "planned", "on_hold", "dropped"];
const STATUS_ALIASES: Record<string, string> = { watchlist: "planned", paused: "on_hold", onhold: "on_hold", abandoned: "dropped" };

/** `by_status` from the library total sensor -> counts in a stable order, known statuses first. */
export function parseStatuses(raw: unknown): StatusCount[] | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const merged = new Map<string, number>();
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    const count = num(value);
    if (count === undefined || count <= 0) continue;
    const normal = name.trim().toLowerCase().replace(/[\s-]+/g, "_");
    const key = STATUS_ALIASES[normal] ?? normal;
    merged.set(key, (merged.get(key) ?? 0) + count);
  }
  if (!merged.size) return undefined;
  const rank = (key: string) => {
    const i = STATUS_ORDER.indexOf(key);
    return i === -1 ? STATUS_ORDER.length : i;
  };
  return [...merged.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => rank(a.key) - rank(b.key) || a.key.localeCompare(b.key));
}

export function buildModel(hass: HomeAssistant, discovery: Discovery, config: RefractCardConfig): Model {
  const ent = (key: RefractKey) => {
    const id = discovery.entities[key];
    return id ? hass.states[id] : undefined;
  };
  const n = (key: RefractKey) => parseNum(ent(key));

  const found = Object.keys(discovery.entities).length > 0;
  const states = Object.values(discovery.entities).map((id) => hass.states[id as string]?.state ?? "unavailable");
  const status: Model["status"] =
    states.length === 0 || states.some((s) => s !== "unavailable" && s !== "unknown")
      ? "ok"
      : states.some((s) => s === "unknown")
        ? "waiting"
        : "unavailable";
  const name = splitAccountName(config.name ?? accountName(hass, discovery));

  const movies = n("movies");
  const shows = n("tv_shows");
  const anime = n("anime");
  const total = n("library_total") ?? sum([movies, shows, anime]);
  const completed = n("completed");
  const inProgress = n("in_progress");
  const upToDate = n("up_to_date");
  const watchlist = n("watchlist");
  const statusSum = sum([completed, inProgress, upToDate, watchlist]);
  const other = total !== undefined && statusSum !== undefined ? Math.max(0, total - statusSum) : undefined;
  const statuses = parseStatuses(ent("library_total")?.attributes?.by_status);

  const showsMin = n("stats_watch_time_shows_minutes");
  const moviesMin = n("stats_watch_time_movies_minutes");
  const animeMin = n("stats_watch_time_anime_minutes");
  const gamesMin = n("stats_games_play_minutes");
  const totalMin = n("stats_watch_time_total_minutes") ?? sum([showsMin, moviesMin, animeMin]);

  const lastState = ent("last_watched");
  const last = isUsable(lastState)
    ? {
        iso: lastState.state,
        title: typeof lastState.attributes.title === "string" ? lastState.attributes.title : undefined,
        season: num(lastState.attributes.season),
        episode: num(lastState.attributes.episode),
      }
    : undefined;

  const current = n("stats_streak_current_days");
  const longest = n("stats_streak_longest_days");

  const nextState = ent("next_up");
  let next: NextUp = { kind: "hidden" };
  if (nextState && nextState.state !== "unavailable") {
    const item = isUsable(nextState) ? parseShowItem(nextState.attributes, nextState.state) : undefined;
    next = item ? { kind: "item", item } : { kind: "empty" };
  }

  let nextItem = next.kind === "item" ? next.item : undefined;

  // last 7 days
  let last7: Last7 | undefined;
  const last7State = ent("last_7_days");
  if (isUsable(last7State) && Array.isArray(last7State.attributes.days)) {
    const days: DayCount[] = last7State.attributes.days
      .map((d: any) => ({ date: String(d?.date ?? ""), episodes: num(d?.episodes) ?? 0, movies: num(d?.movies) ?? 0 }))
      .filter((d: DayCount) => /^\d{4}-\d{2}-\d{2}$/.test(d.date));
    if (days.length) {
      const b = last7State.attributes.busiest_day;
      last7 = {
        days,
        episodes: days.reduce((a, d) => a + d.episodes, 0),
        movies: days.reduce((a, d) => a + d.movies, 0),
        busiest: typeof b?.date === "string" && num(b?.count) ? { date: b.date, count: b.count } : undefined,
      };
    }
  }

  // most watched actor, director, writer, decade, genre and country
  let topPicks: TopPicks | undefined;
  const picksState = ent("top_picks");
  if (isUsable(picksState)) {
    const a = picksState.attributes;
    const picks: TopPicks["picks"] = {};
    for (const kind of PICK_KINDS) {
      const rows: TopPick[] = (Array.isArray(a[kind]) ? a[kind] : [])
        .map((r: any): TopPick | undefined =>
          typeof r?.name === "string" && num(r?.hours) !== undefined
            ? {
                name: r.name,
                hours: r.hours,
                titles: num(r.titles) ?? 0,
                photoUrl: tmdbImage(r.photo),
                code: typeof r.code === "string" && r.code ? r.code : undefined,
                decade: num(r.decade),
              }
            : undefined,
        )
        .filter((x: TopPick | undefined): x is TopPick => !!x);
      if (rows.length) picks[kind] = rows;
    }
    topPicks = { titles: parseNum(picksState) ?? 0, total: num(a.total) ?? 0, pending: num(a.pending) ?? 0, picks };
  }

  // monthly wrap
  let wrap: Wrap | undefined;
  const wrapState = ent("monthly_wrap");
  if (isUsable(wrapState)) {
    const a = wrapState.attributes;
    const months: WrapMonth[] = (Array.isArray(a.months) ? a.months : [])
      .map((r: any): WrapMonth | undefined => {
        if (typeof r?.month !== "string" || !/^\d{4}-\d{2}$/.test(r.month) || !Array.isArray(r.days)) return undefined;
        return {
          month: r.month,
          items: num(r.items) ?? 0,
          episodes: num(r.episodes) ?? 0,
          movies: num(r.movies) ?? 0,
          titles: num(r.titles) ?? 0,
          showTitles: num(r.show_titles) ?? 0,
          animeTitles: num(r.anime_titles) ?? 0,
          movieTitles: num(r.movie_titles) ?? 0,
          minutes: num(r.minutes) ?? 0,
          estimated: !!r.estimated,
          partial: r.partial === true ? true : undefined,
          elapsedDays: num(r.elapsed_days),
          days: r.days.map((d: unknown) => num(d) ?? 0),
          activeDays: num(r.active_days) ?? 0,
          weekendShare: num(r.weekend_share) ?? 0,
          bestStreak: num(r.best_streak) ?? 0,
          busiest: { day: typeof r.busiest?.day === "string" ? r.busiest.day : "", count: num(r.busiest?.count) ?? 0 },
          firstWatch: num(r.first_watch) ?? 0,
          rewatch: num(r.rewatch) ?? 0,
          top: (Array.isArray(r.top) ? r.top : [])
            .filter((x: any) => typeof x?.title === "string")
            .map((x: any) => ({
              title: x.title,
              kind: x.kind === "movie" ? "movie" : "show",
              anime: !!x.anime,
              count: num(x.count) ?? 0,
              poster: tmdbImage(x.poster),
            })),
          genres: (Array.isArray(r.genres) ? r.genres : [])
            .filter((x: any) => typeof x?.name === "string")
            .map((x: any) => ({ name: x.name, titles: num(x.titles) ?? 0 })),
          firsts: Array.isArray(r.firsts)
            ? r.firsts
                .filter((x: any) => typeof x?.name === "string")
                .map((x: any) => ({ code: String(x.code ?? ""), name: x.name, title: String(x.title ?? "") }))
            : undefined,
          games: wrapGames(r.games),
          binge: wrapBinge(r.binge),
        };
      })
      .filter((x: WrapMonth | undefined): x is WrapMonth => !!x);
    const years: WrapYear[] = (Array.isArray(a.years) ? a.years : [])
      .map((r: any): WrapYear | undefined => {
        if (!Number.isInteger(r?.year) || !Array.isArray(r.months) || r.months.length !== 12) return undefined;
        return {
          year: r.year,
          items: num(r.items) ?? 0,
          episodes: num(r.episodes) ?? 0,
          movies: num(r.movies) ?? 0,
          titles: num(r.titles) ?? 0,
          showTitles: num(r.show_titles) ?? 0,
          animeTitles: num(r.anime_titles) ?? 0,
          movieTitles: num(r.movie_titles) ?? 0,
          minutes: num(r.minutes) ?? 0,
          estimated: !!r.estimated,
          months: r.months.map((m: unknown) => num(m) ?? 0),
          activeDays: num(r.active_days) ?? 0,
          weekendShare: num(r.weekend_share) ?? 0,
          bestStreak: num(r.best_streak) ?? 0,
          busiestDay: { day: typeof r.busiest_day?.day === "string" ? r.busiest_day.day : "", count: num(r.busiest_day?.count) ?? 0 },
          busiestMonth: { month: num(r.busiest_month?.month) ?? 1, count: num(r.busiest_month?.count) ?? 0 },
          firstWatch: num(r.first_watch) ?? 0,
          rewatch: num(r.rewatch) ?? 0,
          top: (Array.isArray(r.top) ? r.top : [])
            .filter((x: any) => typeof x?.title === "string")
            .map((x: any) => ({
              title: x.title,
              kind: x.kind === "movie" ? "movie" : "show",
              anime: !!x.anime,
              count: num(x.count) ?? 0,
              poster: tmdbImage(x.poster),
            })),
          genres: (Array.isArray(r.genres) ? r.genres : [])
            .filter((x: any) => typeof x?.name === "string")
            .map((x: any) => ({ name: x.name, titles: num(x.titles) ?? 0 })),
          partial: r.partial === true ? true : undefined,
          elapsedDays: num(r.elapsed_days),
          games: wrapGames(r.games),
          binge: wrapBinge(r.binge),
        };
      })
      .filter((x: WrapYear | undefined): x is WrapYear => !!x);
    wrap = { months, years, pending: num(a.pending) ?? 0, firstsReady: !!a.firsts_ready };
  }

  // average per week
  let average: Average | undefined;
  const avgState = ent("average_per_week");
  if (avgState && avgState.state !== "unavailable") {
    const hours = parseNum(avgState);
    const perWeek = num(avgState.attributes.items_per_week);
    if (hours !== undefined || perWeek !== undefined) {
      const change = avgState.attributes.change_percent;
      average = {
        hours,
        itemsPerWeek: perWeek,
        changePct: typeof change === "number" ? change : null,
        estimated: avgState.attributes.estimated !== false,
        ...(Array.isArray(avgState.attributes.weekly)
          ? { weekly: avgState.attributes.weekly.map((n: unknown) => Math.max(0, num(n) ?? 0)) }
          : {}),
      };
    }
  }

  // catch-up backlog
  let catchup: Catchup | undefined;
  const catchState = ent("catch_up");
  if (catchState && catchState.state !== "unavailable" && catchState.state !== "unknown") {
    const total = parseNum(catchState) ?? 0;
    const raw: unknown[] = Array.isArray(catchState.attributes.shows) ? catchState.attributes.shows : [];
    // Older integration versions don't put the next episode on the backlog rows;
    // the "shows waiting" sensor has it for the first few shows.
    const waiting = new Map<string, ShowItem>();
    const waitingState = ent("shows_waiting");
    if (waitingState && Array.isArray(waitingState.attributes.items)) {
      for (const entry of waitingState.attributes.items) {
        const parsed = parseShowItem(entry);
        if (parsed) waiting.set(showKey(parsed), parsed);
      }
    }
    const shows = raw
      .map((r: any): CatchupShow | undefined => {
        const remaining = num(r?.remaining);
        if (typeof r?.title !== "string" || remaining === undefined) return undefined;
        const posterUrl = tmdbImage(r.poster_url);
        const refractId = typeof r.refract_id === "string" && r.refract_id ? r.refract_id : undefined;
        const row = {
          title: r.title,
          year: num(r.year),
          remaining,
          aired: num(r.aired_episodes),
          isAnime: !!r.is_anime,
          tmdbId: num(r.tmdb_id),
          refractId,
          posterUrl,
        };
        let next: ShowItem | undefined = parseShowItem(
          {
            show: { title: r.title, year: r.year, is_anime: r.is_anime, ids: { tmdb: r.tmdb_id, refract: refractId } },
            next_episode: r.next_episode,
            aired_episodes: r.aired_episodes,
            remaining_episodes: remaining,
            poster_url: posterUrl,
          },
        );
        if (next && (next.season === undefined || next.number === undefined)) next = undefined;
        next ??= waiting.get(showKey(row));
        if (next && (next.season === undefined || next.number === undefined)) next = undefined;
        if (next) next = { ...next, posterUrl: posterUrl ?? next.posterUrl, remaining: next.remaining ?? remaining };
        return { ...row, next };
      })
      .filter((x): x is CatchupShow => !!x);
    catchup = { total, minutes: num(catchState.attributes.estimated_minutes), showCount: num(catchState.attributes.show_count) ?? shows.length, shows };
  }

  // Refract keeps a show with nothing left to watch in its up-next list, and older versions of the
  // integration offered it as "next up". Pass over it, to the next show that has episodes waiting.
  if (next.kind === "item" && next.item.remaining === 0) {
    const current = showKey(next.item);
    const other = catchup?.shows.find((x) => x.next && showKey(x) !== current)?.next;
    next = other ? { kind: "item", item: other } : { kind: "empty" };
    nextItem = next.kind === "item" ? next.item : undefined;
  }

  // still to finish
  let finish: Finish | undefined;
  const finishState = ent("still_to_finish");
  if (isUsable(finishState)) {
    const a = finishState.attributes;
    const group = (raw: any): FinishGroup => ({
      count: Math.max(0, num(raw?.count) ?? 0),
      minutes: num(raw?.minutes),
      episodes: num(raw?.episodes),
      notStarted: num(raw?.not_started),
      started: num(raw?.started),
      unknown: num(raw?.unknown_episodes),
    });
    finish = {
      minutes: parseNum(finishState),
      movies: group(a.movies),
      shows: group(a.shows),
      anime: group(a.anime),
      estimated: a.estimated !== false,
      unknownShows: num(a.unknown_episode_shows) ?? 0,
    };
  }

  // airing this week
  let airing: AiringItem[] | undefined;
  const airState = ent("airing_this_week");
  if (airState && airState.state !== "unavailable" && airState.state !== "unknown") {
    const raw: unknown[] = Array.isArray(airState.attributes.episodes) ? airState.attributes.episodes : [];
    airing = raw
      .map((r: any): AiringItem | undefined =>
        typeof r?.show === "string" && /^\d{4}-\d{2}-\d{2}$/.test(String(r?.date))
          ? { date: r.date, show: r.show, season: num(r.season), number: num(r.number), title: typeof r.title === "string" ? r.title : undefined, isAnime: !!r.is_anime, premiere: !!r.premiere, finale: !!r.finale, airAt: typeof r.air_at === "string" && r.air_at ? r.air_at : undefined }
          : undefined,
      )
      .filter((x): x is AiringItem => !!x);
  }

  // upcoming movies and games
  const upcomingList = (key: "upcoming_movies" | "upcoming_games", attr: string, image: (v: unknown) => string | undefined, field: string) => {
    const state = ent(key);
    if (!state || state.state === "unavailable" || state.state === "unknown") return undefined;
    const raw: unknown[] = Array.isArray(state.attributes[attr]) ? state.attributes[attr] : [];
    return raw
      .map((r: any): UpcomingItem | undefined =>
        typeof r?.title === "string" && r.title && /^\d{4}-\d{2}-\d{2}$/.test(String(r?.date))
          ? {
              title: r.title,
              date: r.date,
              kind: r.kind === "theatrical" || r.kind === "digital" ? r.kind : undefined,
              image: image(r[field]),
            }
          : undefined,
      )
      .filter((x): x is UpcomingItem => !!x);
  };
  const upcomingMovies = upcomingList("upcoming_movies", "movies", tmdbImage, "poster");
  const upcomingGames = upcomingList("upcoming_games", "games", steamImage, "cover");

  const hasPosters = !!nextItem?.posterUrl || !!catchup?.shows.some((x) => x.posterUrl);

  return {
    found,
    status,
    accountMain: name.main,
    accountSub: name.sub,
    last,
    minutes: { total: totalMin, shows: showsMin, movies: moviesMin, anime: animeMin, games: gamesMin },
    library: { total, movies, shows, anime, completed, inProgress, upToDate, watchlist, other, statuses },
    moviesWatched: n("stats_movies_watched"),
    episodesWatched: sum([n("stats_shows_episodes_watched"), n("stats_anime_episodes_watched")]),
    showTitlesWatched: n("stats_shows_titles"),
    animeTitlesWatched: n("stats_anime_titles"),
    gamesPlayed: n("stats_games_played"),
    streak: current !== undefined ? { current, longest: Math.max(longest ?? current, current) } : undefined,
    next,
    last7,
    topPicks,
    wrap,
    average,
    catchup,
    finish,
    airing,
    upcomingMovies,
    upcomingGames,
    hasPosters,
  };
}
