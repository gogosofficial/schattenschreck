// Lokale Vorschau wie bei Cloudflare Pages: Adressen ohne .html, _redirects, _headers, 404-Seite.
//   node tools/vorschau.mjs [port] [ordner]
// /login zeigt 404 wie im Normalfall bei Cloudflare (TEAM_LOGIN ist nicht „an“).
// /api/newsletter antwortet nur zum Schein, es geht nie eine echte Mail raus.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8" };

export async function starten(port = 0, root = new URL("../public", import.meta.url).pathname) {
  const redirects = (await readFile(join(root, "_redirects"), "utf8")).split("\n").filter((l) => l.startsWith("/")).map((l) => l.trim().split(/\s+/));
  const rules = [];
  for (const line of (await readFile(join(root, "_headers"), "utf8")).split("\n")) {
    if (line.startsWith("/")) rules.push({ test: new RegExp("^" + line.trim().replaceAll(".", "\\.").replace("*", ".*") + "$"), headers: {} });
    else if (/^\s+\S+:/.test(line)) { const i = line.indexOf(":"); rules.at(-1).headers[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  }
  const isFile = (path) => stat(path).then((s) => s.isFile(), () => false);

  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://x");
    if (pathname === "/api/newsletter") {
      request.resume();
      return response.writeHead(200, { "Content-Type": "application/json" }).end('{"ok":true}');
    }
    const redirect = redirects.find(([from]) => from === pathname);
    if (redirect) return response.writeHead(Number(redirect[2]) || 302, { Location: redirect[1] }).end();
    if (/^\/(.+)\.html$/.test(pathname)) return response.writeHead(308, { Location: pathname.slice(0, -5).replace(/\/index$/, "/") }).end();

    const clean = normalize(decodeURIComponent(pathname));
    let file = join(root, clean === "/" ? "index.html" : clean);
    let status = 200;
    if (!(await isFile(file))) file += ".html";
    if (pathname === "/login" || !(await isFile(file))) { file = join(root, "404.html"); status = 404; }
    const headers = { "Content-Type": TYPES[extname(file)] || "application/octet-stream" };
    for (const rule of rules) if (rule.test.test(pathname)) Object.assign(headers, rule.headers);
    let body = await readFile(file);
    if (/text|svg|xml/.test(headers["Content-Type"]) && /gzip/.test(request.headers["accept-encoding"] || "")) { body = gzipSync(body); headers["Content-Encoding"] = "gzip"; }
    response.writeHead(status, headers).end(body);
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return server;
}

if (process.argv[1]?.endsWith("vorschau.mjs")) {
  const server = await starten(Number(process.argv[2]) || 8100, process.argv[3]);
  console.log(`http://127.0.0.1:${server.address().port}/`);
}
