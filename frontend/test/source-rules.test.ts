import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const SRC = join(process.cwd(), "src");
const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts"));
const read = (f: string) => readFileSync(join(SRC, f), "utf8");

test("the card has source files to check", () => {
  assert.ok(files.length > 8, files.join(", "));
});

test("the card makes no requests of its own and runs no code from data", () => {
  const banned = [
    [/\bfetch\s*\(/, "fetch"],
    [/XMLHttpRequest/, "XMLHttpRequest"],
    [/sendBeacon/, "sendBeacon"],
    [/new\s+WebSocket/, "WebSocket"],
    [/EventSource/, "EventSource"],
    [/\bimport\s*\(/, "dynamic import"], // except lazy.ts, checked below
    [/\beval\s*\(/, "eval"],
    [/new\s+Function\b/, "new Function"],
    [/\binnerHTML\b|\bouterHTML\b/, "innerHTML"],
    [/unsafeHTML|unsafeSVG|unsafeCSS/, "unsafe Lit directives"],
    [/document\.write/, "document.write"],
    [/insertAdjacentHTML/, "insertAdjacentHTML"],
    [/setAttribute\(\s*["']on/i, "an event handler attribute"],
  ] as const;
  for (const file of files) {
    // lazy.ts may load the card's own editor file, and nothing else (next test)
    const text = file === "lazy.ts" ? read(file).replace(/import\(new URL\(`\.\/refract-card-editor\.js\?v=\$\{VERSION\}`, import\.meta\.url\)\.href\)/, "") : read(file);
    for (const [pattern, name] of banned) assert.doesNotMatch(text, pattern, `${file} uses ${name}`);
  }
});

test("the only dynamic import loads the card's own editor, from next to the card", () => {
  const imports = files.flatMap((f) => [...read(f).matchAll(/\bimport\s*\(([^;]*)/g)].map((m) => `${f}: ${m[1]}`));
  assert.equal(imports.length, 1, imports.join("\n"));
  assert.match(imports[0], /^lazy\.ts: new URL\(`\.\/refract-card-editor\.js\?v=\$\{VERSION\}`, import\.meta\.url\)/);
});

test("the card talks to Home Assistant through two calls only", () => {
  const calls: string[] = [];
  for (const file of files.filter((f) => f !== "types.ts")) {
    for (const m of read(file).matchAll(/\.call(?:WS|Service)\b[^;]{0,140}/g)) calls.push(m[0].replace(/\s+/g, " "));
  }
  const text = calls.join("\n");
  assert.equal(calls.length, 2, text);
  assert.match(text, /config\/entity_registry\/get/);
  assert.match(text, /mark_episode_watched/);
});

test("the only web addresses in the card are links to documentation and TMDB", () => {
  const found = new Set<string>();
  for (const file of files.filter((f) => !f.startsWith("translations"))) {
    for (const m of read(file).matchAll(/https?:\/\/[A-Za-z0-9.-]+/g)) found.add(m[0]);
  }
  for (const url of found) assert.match(url, /^https:\/\/(github\.com|www\.themoviedb\.org|image\.tmdb\.org)$/, url);
});
