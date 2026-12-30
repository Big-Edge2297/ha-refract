import type { DurationFormat, FunStatMode, HassEntity, HomeAssistant } from "./types";
import { languageOf, tn } from "./localize";

const DAY_MS = 86_400_000;

export function parseNum(state?: HassEntity): number | undefined {
  if (!state) return undefined;
  const s = state.state;
  if (s === "unknown" || s === "unavailable" || s === "" || s == null) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

export function isUsable(state?: HassEntity): state is HassEntity {
  return !!state && state.state !== "unavailable" && state.state !== "unknown";
}

// Intl formatters are slow to build (the year heatmap needed ~400 a render): made once per language
// and options, then reused. The caches stay tiny: a handful of languages times a handful of options.
const numberFormats = new Map<string, Intl.NumberFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();
const regionNames = new Map<string, Intl.DisplayNames>();

export function fmtNumber(n: number, lang = "en", maxFractionDigits = 0): string {
  try {
    const key = `${lang}|${maxFractionDigits}`;
    let format = numberFormats.get(key);
    if (!format) numberFormats.set(key, (format = new Intl.NumberFormat(lang, { maximumFractionDigits: maxFractionDigits })));
    return format.format(n);
  } catch {
    return String(Math.round(n));
  }
}

/** A date formatter for `lang` with these options, built once. */
export function dateFormat(lang: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${lang}|${JSON.stringify(options)}`;
  let format = dateFormats.get(key);
  if (!format) dateFormats.set(key, (format = new Intl.DateTimeFormat(lang, options)));
  return format;
}

/** A country's name in `lang` (undefined when the browser doesn't know the code), built once per language. */
export function regionName(lang: string, code: string): string | undefined {
  try {
    let names = regionNames.get(lang);
    if (!names) regionNames.set(lang, (names = new Intl.DisplayNames([lang], { type: "region" })));
    return names.of(code.toUpperCase());
  } catch {
    return undefined;
  }
}

/** Text keys of the units; the card picks the plural form with `tn(hass, unit, n)`. */
export type UnitKey = "unit.month" | "unit.day" | "unit.hour" | "unit.min";
export interface DurationPart {
  value: string;
  /** The number itself, which decides the plural form of the unit. */
  n: number;
  unit: UnitKey;
  short: string;
}

/** An average month, 365.25 / 12 days. The fun stat counts months the same way. */
export const DAYS_PER_MONTH = 30.4375;
const MONTH_MINUTES = DAYS_PER_MONTH * 1440;

/** Abbreviations that differ from "mo", "d", "h" and "min": mois, giorni, uur, maanden. */
const ABBREVIATIONS: Record<string, Partial<Record<"mo" | "d" | "h" | "min", string>>> = {
  de: { mo: "Mon." },
  es: { mo: "m" },
  fr: { mo: "mois", d: "j" },
  it: { mo: "m", d: "g" },
  nl: { mo: "mnd", h: "u" },
  pl: { mo: "mies." },
  pt: { mo: "m" },
};

const part = (n: number, unit: "mo" | "d" | "h" | "min", lang: string): DurationPart => {
  const value = fmtNumber(n, lang);
  const short = ABBREVIATIONS[lang.split("-")[0]]?.[unit] ?? unit;
  if (unit === "mo") return { value, n, unit: "unit.month", short };
  if (unit === "d") return { value, n, unit: "unit.day", short };
  if (unit === "h") return { value, n, unit: "unit.hour", short };
  return { value, n, unit: "unit.min", short };
};

/**
 * Breaks a number of minutes into display parts such as 266 days + 14 hours,
 * or, in the "months" format, 8 months + 23 days + 2 hours.
 */
export function durationParts(minutes: number, format: DurationFormat = "days_hours", lang = "en"): DurationPart[] {
  const total = Math.max(0, Math.round(minutes));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;

  if (format === "hours") {
    const allHours = Math.floor(total / 60);
    return allHours > 0 ? [part(allHours, "h", lang)] : [part(mins, "min", lang)];
  }
  if (format === "months") {
    const months = Math.floor(total / MONTH_MINUTES);
    if (months >= 1) {
      // days and hours stay even when they are 0, so the three parts always line up
      const rest = total - months * MONTH_MINUTES;
      return [part(months, "mo", lang), part(Math.floor(rest / 1440), "d", lang), part(Math.floor((rest % 1440) / 60), "h", lang)];
    }
    // under a month it reads like "days and hours" below
  }
  if (format === "auto") {
    if (days >= 1) return [part(days, "d", lang), part(hours, "h", lang)];
    if (hours >= 1) return [part(hours, "h", lang), part(mins, "min", lang)];
    return [part(mins, "min", lang)];
  }
  // days + hours, but nothing is padded with a zero: "21 h" rather than "0 d 21 h"
  if (days >= 1) return [part(days, "d", lang), part(hours, "h", lang)];
  if (hours >= 1) return [part(hours, "h", lang)];
  return [part(mins, "min", lang)];
}

/** Compact text such as "206 d 23 h", or "6mo 24d 8h" in the "months" format. */
export function durationText(minutes: number, format: DurationFormat = "days_hours", lang = "en"): string {
  const glue = format === "months" ? "" : " ";
  return durationParts(minutes, format, lang)
    .map((p) => `${p.value}${glue}${p.short}`)
    .join(" ");
}

/** Whole-number percentages that add up to exactly 100 (largest remainder). */
export function shares(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

/**
 * A CSS gradient for a stacked bar whose colors flow into each other.
 *
 * Every item gets the share of the bar its value has (at least `minShare` percent, so a tiny one still
 * shows), and at each boundary the two colors blend over `blendPx` pixels on either side. Where a
 * segment is narrower than the blend, its color is a peak the neighbours flow through. It is one
 * gradient, so there are no seams or gaps at any display scaling.
 */
export function blendedBar(items: Array<{ value: number; color: string }>, blendPx = 20, minShare = 1.2, oklab = false): string {
  const live = items.filter((i) => i.value > 0);
  if (live.length === 0) return "none";
  if (live.length === 1) return live[0].color;
  const total = live.reduce((sum, i) => sum + i.value, 0);
  const floored = live.map((i) => Math.max(i.value / total, minShare / 100));
  const sum = floored.reduce((a, b) => a + b, 0);
  const stops: string[] = [`${live[0].color} 0%`];
  let at = 0;
  for (let k = 0; k < live.length - 1; k++) {
    at += (floored[k] / sum) * 100;
    const pos = Math.round(at * 1000) / 1000;
    stops.push(`${live[k].color} calc(${pos}% - ${blendPx}px)`, `${live[k + 1].color} calc(${pos}% + ${blendPx}px)`);
  }
  stops.push(`${live[live.length - 1].color} 100%`);
  return `linear-gradient(${oklab ? "in oklab " : ""}to right, ${stops.join(", ")})`;
}

/**
 * The `style` for a blended bar: blended in the OKLab color space where the browser can, which keeps
 * the mixes between two colors clean instead of gray, and in plain sRGB where it can't.
 */
export function blendedBarStyle(items: Array<{ value: number; color: string }>): string {
  const plain = blendedBar(items);
  return plain === "none" || !plain.startsWith("linear-gradient")
    ? `background:${plain}`
    : `background:${plain};background:${blendedBar(items, 20, 1.2, true)}`;
}

/**
 * How long the time left would take at the current pace, as a number of weeks, months or years
 * ("about 12 weeks"). `undefined` when either figure is missing or zero.
 */
export function pace(
  minutesLeft: number | undefined,
  hoursPerWeek: number | undefined,
): { unit: "week" | "month" | "year"; n: number } | undefined {
  if (!minutesLeft || minutesLeft <= 0 || !hoursPerWeek || hoursPerWeek <= 0) return undefined;
  const weeks = minutesLeft / 60 / hoursPerWeek;
  if (weeks < 9) return { unit: "week", n: Math.max(1, Math.round(weeks)) };
  const months = weeks / 4.345;
  if (months < 24) return { unit: "month", n: Math.max(2, Math.round(months)) };
  const years = weeks / 52.18;
  return { unit: "year", n: Math.round(years * 2) / 2 };
}

/**
 * The points of a small trend line through `values`, for an SVG `viewBox` of `width` x `height`:
 * evenly spaced from left to right, the highest value at the top, the lowest at the bottom (a flat
 * series is drawn in the middle). `pad` keeps the stroke inside the box.
 */
export function sparkPoints(values: number[], width: number, height: number, pad = 3): Array<[number, number]> {
  if (values.length < 2) return [];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const step = (width - 2 * pad) / (values.length - 1);
  return values.map((v, i) => [
    Math.round((pad + i * step) * 100) / 100,
    Math.round((hi === lo ? height / 2 : height - pad - ((v - lo) / (hi - lo)) * (height - 2 * pad)) * 100) / 100,
  ]);
}

// ---------------------------------------------------------------- fun stats

type FunKind = Exclude<FunStatMode, "rotate">;

/**
 * Comparisons that divide the total by the length of something. Shown from two of them up.
 * Approximations: a flight around the world at about 900 km/h, an average movie of 100 minutes,
 * a 22-episode season of 42 minutes, a marathon in 4 h 30, an Apollo trip to the Moon of 3 days,
 * and the IMDb Top 250 as 250 films of about 130 minutes.
 */
const RATIO_MINUTES: Partial<Record<FunKind, number>> = {
  workweeks: 40 * 60,
  lotr: 228 + 235 + 263,
  flights: 2670,
  movies: 100,
  seasons: 22 * 42,
  marathons: 270,
  moon: 3 * 1440,
  imdb: 250 * 130,
};

/** The order they rotate in. */
const FUN_KINDS: FunKind[] = ["months", "workweeks", "lotr", "flights", "sleep", "movies", "seasons", "marathons", "moon", "imdb"];

function funText(hass: HomeAssistant | undefined, kind: FunKind, minutes: number): string | undefined {
  const lang = languageOf(hass);
  // The plural form follows the number as it is shown: 1.0 months is "1 month", 1.4 is "1.4 months".
  const say = (key: string, value: number, digits = 0) => {
    const shown = digits ? Math.round(value * 10 ** digits) / 10 ** digits : Math.round(value);
    return tn(hass, key, shown, { n: fmtNumber(value, lang, digits) });
  };
  const days = minutes / 1440;
  if (kind === "months") {
    if (days < 1) return undefined;
    if (days < 30) return say("fun.days", days);
    const months = days / DAYS_PER_MONTH;
    if (months < 24) return say("fun.months", months, 1);
    return say("fun.years", months / 12, 1);
  }
  if (kind === "sleep") {
    const nights = minutes / (8 * 60);
    if (nights < 365) return nights >= 2 ? say("fun.sleep_nights", nights) : undefined;
    return say("fun.sleep_years", nights / 365.25, 1);
  }
  const unit = RATIO_MINUTES[kind];
  if (!unit) return undefined;
  const times = minutes / unit;
  return times >= 2 ? say(`fun.${kind}`, times) : undefined;
}

/** One friendly comparison for the hero. Rotates once a day in "rotate" mode. */
export function funStatText(
  hass: HomeAssistant | undefined,
  minutes: number,
  mode: FunStatMode = "rotate",
  now: number = Date.now(),
): string | undefined {
  if (!(minutes >= 1440)) return undefined;
  if (mode !== "rotate") return funText(hass, mode, minutes);
  const available = FUN_KINDS.filter((k) => funText(hass, k, minutes));
  if (!available.length) return undefined;
  const pick = available[Math.floor(now / DAY_MS) % available.length];
  return funText(hass, pick, minutes);
}

// ------------------------------------------------------------------ streak

/** Day number (days since epoch) of an instant in a given time zone. */
export function localDayIndex(date: Date, timeZone?: string): number {
  const parts = dateFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Math.round(Date.UTC(get("year"), get("month") - 1, get("day")) / DAY_MS);
}

export interface StreakDay {
  label: string;
  filled: boolean;
  today: boolean;
}

export interface StreakDots {
  days: StreakDay[];
  todayFilled: boolean;
  /** The streak ran through yesterday, so today can still extend it. */
  stillTimeToday: boolean;
}

/**
 * Builds the last seven days. The sensors have no per-day history, so the days
 * are inferred from the streak length and the timestamp of the last watch.
 */
export function streakDots(opts: {
  now: Date;
  lastWatchedIso?: string;
  current: number;
  timeZone?: string;
  lang?: string;
}): StreakDots {
  const { now, lastWatchedIso, current, timeZone, lang = "en" } = opts;
  const today = localDayIndex(now, timeZone);
  const last = lastWatchedIso ? new Date(lastWatchedIso) : undefined;
  const lastIdx = last && !isNaN(last.getTime()) ? localDayIndex(last, timeZone) : undefined;
  const label = dateFormat(lang, { weekday: "narrow", timeZone: "UTC" });

  const days: StreakDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const idx = today - i;
    const filled = lastIdx !== undefined && current > 0 && idx <= lastIdx && idx > lastIdx - current;
    days.push({ label: label.format(new Date(idx * DAY_MS)), filled, today: i === 0 });
  }
  const todayFilled = days[6].filled;
  return {
    days,
    todayFilled,
    stillTimeToday: !todayFilled && current > 0 && lastIdx === today - 1,
  };
}

// ------------------------------------------------------------------- days

/** `YYYY-MM-DD` of an instant in a time zone (undefined = the browser's). */
export function isoDay(date: Date, timeZone?: string): string {
  const parts = dateFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Weekday name of a plain `YYYY-MM-DD` date, in the user's language. */
export function weekdayName(iso: string, lang: string, style: "narrow" | "short" | "long"): string {
  return dateFormat(lang, { weekday: style, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** Clock time of an instant, in the user's time zone and 12/24 h preference ("08:00" / "8:00 AM"). */
export function timeOfDay(iso: string, lang: string, timeZone?: string, hour12?: boolean): string | undefined {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  try {
    return dateFormat(lang, { hour: "numeric", minute: "2-digit", timeZone, hour12 }).format(date);
  } catch {
    return undefined;
  }
}

// ------------------------------------------------------------- countdowns

const relativeFormats = new Map<string, Intl.RelativeTimeFormat>();

/** Whole days from one `YYYY-MM-DD` to another (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : NaN;
}

/**
 * How far off a release is, in the user's language: "tomorrow", "in 9 days", "in 5 weeks",
 * "in 4 months". Days up to two weeks, then weeks up to about two months, then months.
 */
export function countdown(days: number, lang: string): string {
  let value = days;
  let unit: Intl.RelativeTimeFormatUnit = "day";
  if (days >= 60) {
    value = Math.round(days / 30.44);
    unit = "month";
  } else if (days >= 14) {
    value = Math.round(days / 7);
    unit = "week";
  }
  try {
    let format = relativeFormats.get(lang);
    if (!format) relativeFormats.set(lang, (format = new Intl.RelativeTimeFormat(lang, { numeric: "auto" })));
    return format.format(value, unit);
  } catch {
    return `+${days}d`;
  }
}
