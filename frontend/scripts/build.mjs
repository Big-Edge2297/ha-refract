import { build, context } from "esbuild";
import { copyFileSync, readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const www = "../custom_components/refract/www";
// The card; the editor and the flag font are files of their own next to it, fetched only when needed
const options = {
  entryPoints: ["src/index.ts"],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2021",
  legalComments: "none",
  outfile: `${www}/refract-stats-card.js`,
  define: { __VERSION__: JSON.stringify(pkg.version) },
  logLevel: "info",
};

const editor = { ...options, entryPoints: ["src/editor.ts"], outfile: `${www}/refract-card-editor.js` };
copyFileSync("src/assets/TwemojiCountryFlags.woff2", `${www}/flags.woff2`);

if (process.argv.includes("--watch")) {
  for (const o of [options, editor]) await (await context(o)).watch();
  console.log("Watching src/ for changes…");
} else {
  await build(options);
  await build(editor);
}
