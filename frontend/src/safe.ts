/** Checks for the values the card takes from entity attributes and its own configuration. */

const IMAGE_PATH = /^\/t\/p\/[A-Za-z0-9_]{1,16}\/[A-Za-z0-9_-]{1,64}\.(?:jpg|jpeg|png|webp)$/;

/**
 * An image address from the integration, or undefined. Only https addresses on TMDB's image host
 * pass: the integration builds them from TMDB's paths, so anything else did not come from it.
 */
export function tmdbImage(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 300) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  const ok =
    url.protocol === "https:" &&
    url.hostname === "image.tmdb.org" &&
    url.port === "" &&
    url.username === "" &&
    url.password === "" &&
    url.search === "" &&
    url.hash === "" &&
    IMAGE_PATH.test(url.pathname) &&
    // the address as written must be the address that was checked (no encoded or hidden parts)
    value === url.href;
  return ok ? value : undefined;
}

const STEAM_PATH = /^\/store_item_assets\/steam\/apps\/\d{1,10}\/(?:[0-9a-f]{40}\/)?[A-Za-z0-9_]{1,80}\.(?:jpg|png|webp)$/;
const STEAM_QUERY = /^(?:\?t=\d{1,12})?$/;

/**
 * A Steam cover address from the integration, or undefined. Only https addresses of a store image on
 * Steam's image host pass (the integration builds them from the store's asset list).
 */
export function steamImage(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 300) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  const ok =
    url.protocol === "https:" &&
    url.hostname === "shared.akamai.steamstatic.com" &&
    url.port === "" &&
    url.username === "" &&
    url.password === "" &&
    url.hash === "" &&
    STEAM_PATH.test(url.pathname) &&
    STEAM_QUERY.test(url.search) &&
    value === url.href;
  return ok ? value : undefined;
}

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTION = /^(?:rgb|rgba|hsl|hsla)\(\s*[0-9a-z.%\s,/+-]{1,60}\)$/i;
const VARIABLE = /^var\(\s*--[a-z0-9-]{1,60}\s*(?:,\s*(?:#[0-9a-f]{3,8}|[a-z]{3,20})\s*)?\)$/i;
const NAMED = /^[a-z]{3,20}$/i;

/**
 * A colour from the card configuration (hex, rgb(), hsl(), a CSS variable or a colour name), or
 * undefined. Anything else is left out, so a configuration cannot add other CSS to the card.
 */
export function safeColor(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim();
  if (!v || v.length > 80) return undefined;
  return HEX.test(v) || FUNCTION.test(v) || VARIABLE.test(v) || NAMED.test(v) ? v : undefined;
}

/** A share between 0 and 100 for a bar width; anything that is not a number counts as 0. */
export function clampPercent(n: number): number {
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}
