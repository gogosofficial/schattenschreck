// Höhentest: Am Handy klappt die Adressleiste beim Scrollen ein und aus, die Fensterhöhe ändert sich.
// Dabei darf nichts größer, kleiner oder verschoben werden. Beim Drehen muss sich alles neu anpassen.
//   npm install --no-save playwright && npx playwright install chromium
//   node tools/hoehentest.mjs            (anderer Ordner als public/: als Argument angeben)
//   BROWSER=webkit node tools/hoehentest.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const { [process.env.BROWSER || "chromium"]: browserType } = createRequire(import.meta.url)("playwright");
const ROOT = process.argv[2] || new URL("../public", import.meta.url).pathname;
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const PHONES = [[320, 568], [360, 640], [360, 740], [375, 667], [375, 745], [393, 700], [393, 745], [393, 852], [430, 800], [430, 932]];
const DELTAS = [40, 60, 80, 100, 120, 100, 80, 60, 40, 0, -40, -60, -80, -100, -120, -80, -40, 0];

const server = createServer(async (request, response) => {
  const path = normalize(new URL(request.url, "http://x").pathname);
  const file = join(ROOT, path === "/" ? "index.html" : path);
  try {
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await browserType.launch();

const problems = [];
const rows = [];

async function open(width, height, { touch = true } = {}) {
  const mobile = touch && browserType.name() !== "firefox" ? { isMobile: true, hasTouch: true } : {};
  const context = await browser.newContext({ viewport: { width, height }, ...mobile });
  await context.addInitScript(() => {
    sessionStorage.setItem("schattenschreck_von_unterseite", "1");
    localStorage.setItem("schattenschreck_cookie_consent_v2", JSON.stringify({ choice: "denied", time: Date.now() }));
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  return page;
}

// Größe und Platz auf der Seite, auf ein hundertstel Pixel
const measure = (page, selectors) => page.evaluate((list) => Object.fromEntries(list.map((selector) => {
  const el = document.querySelector(selector);
  const rect = el.getBoundingClientRect();
  const box = [rect.left, rect.top + (el.closest(".modal, .header") ? 0 : window.scrollY), rect.width, rect.height];
  return [selector, `${getComputedStyle(el).fontSize} ${box.map((n) => n.toFixed(2)).join(" ")}`];
})), selectors);

async function resizeAndCompare(page, name, width, height, selectors) {
  const before = await measure(page, selectors);
  const changed = new Set();
  for (const delta of DELTAS) {
    await page.setViewportSize({ width, height: height + delta });
    await page.waitForTimeout(60);
    const now = await measure(page, selectors);
    for (const selector of selectors) {
      if (now[selector] !== before[selector] && !changed.has(selector)) {
        changed.add(selector);
        problems.push(`${name}, Höhe ${delta > 0 ? "+" : ""}${delta}: ${selector} ändert sich von „${before[selector]}“ zu „${now[selector]}“`);
      }
    }
  }
}

const HERO = [".hero", ".hero-photo", ".hero-title", ".hero-date", ".hero-free", ".hero-inner .primary-button", ".header", "#eckdaten", "#erlebnis", "#galerie", "footer"];
const TURNED = HERO.slice(0, 6);
const GALLERY = ["#galleryContent", "#galleryStage", "#galleryNext", "#galleryDownload"];

async function phone([width, height]) {
  const name = `${width} x ${height}`;
  const page = await open(width, height);
  const seen = await page.evaluate(() => [".hero-title", ".hero-date", ".hero-free", ".hero-inner .primary-button"].filter((s) => document.querySelector(s).getBoundingClientRect().bottom > innerHeight));
  if (seen.length) problems.push(`${name}: nach dem Laden nicht im Bild: ${seen.join(", ")}`);

  rows.push(`${name.padEnd(10)} Startbereich ${(await measure(page, [".hero"]))[".hero"].split(" ").at(-1)} px hoch`);
  await resizeAndCompare(page, name, width, height, HERO);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
  await resizeAndCompare(page, `${name} gescrollt`, width, height, HERO);

  // Drehen: danach muss alles so aussehen, als wäre die Seite in diesem Format geöffnet worden
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  for (const [w, h] of [[height, width], [width, height]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(700);
    const fresh = await open(w, h);
    const [turned, expected] = [await measure(page, TURNED), await measure(fresh, TURNED)];
    for (const selector of Object.keys(expected)) {
      if (turned[selector] !== expected[selector]) problems.push(`${name} gedreht auf ${w} x ${h}: ${selector} ist „${turned[selector]}“ statt „${expected[selector]}“`);
    }
    if (w > h) await resizeAndCompare(fresh, `${w} x ${h} quer`, w, h, HERO);
    await fresh.context().close();
  }

  await page.locator(".shots:visible .shot").first().click();
  await page.waitForTimeout(700);
  await resizeAndCompare(page, `${name} Galerie`, width, height, GALLERY);
  await page.context().close();

}

// Am PC mit Maus wächst der Startbereich weiter mit der Fensterhöhe
async function desktop() {
  const page = await open(1440, 900, { touch: false });
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.waitForTimeout(700);
  const fresh = await open(1440, 760, { touch: false });
  const [turned, expected] = [await measure(page, TURNED), await measure(fresh, TURNED)];
  if (JSON.stringify(turned) !== JSON.stringify(expected)) problems.push("PC 1440: Startbereich passt sich der neuen Fensterhöhe nicht an.");
  await page.context().close();
  await fresh.context().close();
}

const queue = [...PHONES.map((size) => () => phone(size)), desktop];
await Promise.all([1, 2, 3].map(async () => {
  while (queue.length) await queue.shift()();
}));
await browser.close();
server.close();

console.log(rows.sort().join("\n"));
if (problems.length) {
  console.error(`\n✗ ${problems.length} Probleme gefunden:\n\n  • ${problems.join("\n  • ")}`);
  process.exitCode = 1;
} else {
  console.log(`\n✓ Höhentest bestanden: ${PHONES.length} Handygrößen, Startbereich, Galerie und Drehen`);
}
