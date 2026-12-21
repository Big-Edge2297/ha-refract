import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
// Serves the demo page and the built card, and nothing else of the repository (no .git, no local
// notes), to this computer only.
const root = resolve(process.cwd(), "..");
const allowed = ["frontend/demo/", "custom_components/refract/www/"];
const port = Number(process.env.PORT) || 5173;

createServer(async (req, res) => {
  // only asked for by name from this computer: a web page can't reach it through another host name
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host ?? "")) {
    res.writeHead(421).end("Misdirected request");
    return;
  }
  const url = new URL(req.url ?? "/", "http://localhost");
  let path;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end("Bad request"); // a malformed %-escape must not stop the server
    return;
  }
  // Backslashes and NUL are never part of a real address here: refuse them before anything else (on
  // Linux and macOS `normalize` keeps "..\\" as a name, which `join` would then resolve)
  if (/[\\\0]/.test(path)) {
    res.writeHead(400).end("Bad request");
    return;
  }
  const wanted = path === "/" ? "frontend/demo/index.html" : path.replace(/^\/+/, "");
  const file = resolve(root, wanted);
  if (!allowed.some((dir) => file.startsWith(resolve(root, dir) + sep))) {
    res.writeHead(404).end("Not found");
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Demo running at http://127.0.0.1:${port}  (run "npm run build" after editing src/)`));
