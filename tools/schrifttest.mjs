// Schrifttest: zählt alle Kombinationen aus Schrift, Größe, Stärke, Schreibweise und Farbe auf den Besucherseiten.
// Benutzung:  node tools/schrifttest.mjs [Ordner]     (braucht Playwright, siehe README „Schriftsystem“)
// Erlaubt sind je Bildschirmgröße höchstens 10, gezählt über alle Seiten und Zustände
// (Tor, Startseite, Handymenü, Galerie, Cookie-Banner, Formular mit Fehlern, Serverfehler und Erfolg).
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const MAX = 10;
const ROOT = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const { chromium } = createRequire(import.meta.url)("playwright");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };

const server = createServer((request, response) => {
  const path = normalize(decodeURIComponent(request.url.split("?")[0]));
  const file = [path, `${path}.html`, join(path, "index.html")].map((p) => join(ROOT, p)).find((f) => existsSync(f) && statSync(f).isFile());
  response.writeHead(file ? 200 : 404, { "Content-Type": TYPES[file ? extname(file) : ".html"] || "application/octet-stream" });
  response.end(readFileSync(file || join(ROOT, "404.html")));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

// Sichtbare Texte (auch Feldeingaben) mit ihrer Darstellung
const collect = () => {
  const found = {};
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push([walker.currentNode.parentElement, walker.currentNode.data.trim()]);
  document.querySelectorAll("input:not([type=checkbox])").forEach((el) => texts.push([el, `Feld ${el.name}`]));
  for (const [el, text] of texts) {
    if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) || el.closest(".sr-only, .nl-hp, .skip-link, .img-fallback-text, .intro-open")) continue;
    if (!el.checkVisibility({ visibilityProperty: true }) || !el.getClientRects().length) continue;
    const s = getComputedStyle(el);
    const key = [s.fontFamily.split(",")[0].replace(/"/g, ""), `${parseFloat(s.fontSize).toFixed(1).replace(".0", "")}px`, s.fontWeight, s.textTransform === "uppercase" ? "GROSS" : "normal", s.color].join(" ");
    (found[key] ||= []).push(`${el.className || el.tagName}: ${text.slice(0, 24)}`);
  }
  return found;
};

const browser = await chromium.launch();
let failed = false;
const report = await Promise.all([[390, 844], [1440, 900]].map(async ([width, height]) => {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 900, hasTouch: width < 900 });
  const page = await context.newPage();
  const all = {};
  const add = async (state) => {
    for (const [key, uses] of Object.entries(await page.evaluate(collect))) (all[key] ||= []).push(...uses.map((u) => `${state}, ${u}`));
  };
  let status = 500;
  await page.route("**/api/newsletter", (route) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ ok: status === 200 }) }));

  await page.goto(base);
  await page.waitForTimeout(500);
  await add("Tor");
  await page.goto(`${base}/impressum`);
  await add("Impressum");
  await page.goto(base);
  await page.waitForTimeout(900);
  await add("Startseite");
  await page.click("#cookieDeny");
  if (width < 900) {
    await page.click("#menuButton");
    await page.waitForTimeout(400);
    await add("Menü");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
  }
  for (const details of await page.$$("details")) await details.evaluate((el) => { el.open = true; });
  await add("Aufgeklappt");
  await page.click("#nlSubmit");
  await add("Formular mit Fehlern");
  await page.fill("#nlName", "Test");
  await page.fill("#nlEmail", "test@example.com");
  await page.check("#nlConsent");
  await page.click("#nlSubmit");
  await page.waitForTimeout(400);
  await add("Serverfehler");
  status = 200;
  await page.click("#nlSubmit");
  await page.waitForTimeout(400);
  await add("Erfolg");
  await page.click(".shots.is-active .shot >> nth=0");
  await page.waitForTimeout(700);
  await add("Galerie");
  for (const path of ["datenschutz", "newsletter-danke", "gibtsnicht"]) {
    await page.goto(`${base}/${path}`);
    await add(path);
  }
  await context.close();
  return [width, all];
}));

for (const [width, all] of report) {
  const keys = Object.keys(all).sort();
  console.log(`${width} px: ${keys.length} Kombinationen (erlaubt: ${MAX})`);
  keys.forEach((key) => console.log(`  ${key.padEnd(52)} ${all[key].length} x, z. B. ${all[key][0]}`));
  if (keys.length > MAX) failed = true;
}
await browser.close();
server.close();
console.log(failed ? "\n✗ Zu viele Schriftkombinationen. Bitte die Rollen aus base.css („Schriftsystem“) benutzen." : "\n✓ Schrifttest bestanden");
process.exit(failed ? 1 : 0);
