// Höhentest: Am Handy klappt die Adressleiste beim Scrollen ein und aus, die Fensterhöhe ändert sich.
// Dabei darf nichts größer, kleiner oder verschoben werden. Beim Drehen muss sich alles neu anpassen.
//   npm install --no-save playwright && npx playwright install chromium
//   node tools/hoehentest.mjs            (anderer Ordner als public/: als Argument angeben)
//   BROWSER=webkit node tools/hoehentest.mjs
import { createRequire } from "node:module";
import { starten } from "./vorschau.mjs";

const { [process.env.BROWSER || "chromium"]: browserType } = createRequire(import.meta.url)("playwright");
const ROOT = process.argv[2] || new URL("../public", import.meta.url).pathname;
const PHONES = [[320, 568], [360, 640], [360, 740], [375, 667], [375, 745], [393, 700], [393, 745], [393, 852], [430, 800], [430, 932]];
const DELTAS = [40, 60, 80, 100, 120, 100, 80, 60, 40, 0, -40, -60, -80, -100, -120, -80, -40, 0];

const server = await starten(0, ROOT);
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await browserType.launch();

const problems = [];
const rows = [];

async function open(width, height, { gate = false, touch = true, path = "/" } = {}) {
  const mobile = touch && browserType.name() !== "firefox" ? { isMobile: true, hasTouch: true } : {};
  const context = await browser.newContext({ viewport: { width, height }, ...mobile, bypassCSP: gate });
  await context.addInitScript((skipGate) => {
    if (skipGate) sessionStorage.setItem("schattenschreck_von_unterseite", "1");
    localStorage.setItem("schattenschreck_cookie_consent_v2", JSON.stringify({ choice: "denied", time: Date.now() }));
  }, !gate);
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date("2027-09-01T12:00:00Z")); // Sonst ändert der Countdown beim Messen seine Breite
  await page.goto(url + path, { waitUntil: "load" });
  if (gate) await page.addStyleTag({ content: "* { animation-play-state: paused !important; }" }); // Das Tor hält an, damit man messen kann
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  return page;
}

// Größe und Platz auf der Seite, auf ein hundertstel Pixel. Bewegte Teile (Nebel, Kamera) nur mit ihrer Layoutgröße
const measure = (page, selectors) => page.evaluate((list) => Object.fromEntries(list.map((selector) => {
  const el = document.querySelector(selector);
  const rect = el.getBoundingClientRect();
  const moving = el.closest(".tor-camera");
  const box = moving ? [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]
    : [rect.left, rect.top + (el.closest(".lichtkasten, .intro-screen, .kopf") ? 0 : window.scrollY), rect.width, rect.height];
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

const START = [".start", ".start-fotos img:nth-child(2)", ".start h1", ".start-satz", ".start-fakten", ".start .knoepfe", ".countdown", ".kopf", "#umzug", ".umzug-neu", "#erlebnis", "#galerie", "#newsletter", ".fuss"];
const GATE = [".tor-camera", ".tor-hintergrund", ".tor", ".tor-schatten", ".intro-logo"];
// Der schwarze Grund (#galleryModal) deckt absichtlich immer das ganze Fenster, gemessen wird der Inhalt
const GALLERY = ["#galleryTrack", "#galleryNext", "#galleryClose", "#galleryTrack figure:first-child img"];
// Unterseiten: feste Stellen von oben bis unten
const SUBPAGES = {
  "/besuch": ["h1", ".besuch-foto", ".eckdaten", ".warnung", ".fragen", ".fuss"],
  "/galerie": ["h1", "#jahr-2026", "#jahr-2023", ".fuss"],
  "/ueber-uns": ["h1", ".jahr", ".jahr:last-child", ".jahr-neu", ".fuss"],
  "/mitmachen": ["h1", ".besuch-foto", ".liste", ".fuss"],
  "/gibt-es-nicht": ["h1", ".nichts .knopf", ".fuss"],
};
const titleSize = (page) => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".start h1")).fontSize));

async function phone([width, height]) {
  const name = `${width} x ${height}`;
  const page = await open(width, height);

  const start = await titleSize(page);
  await page.setViewportSize({ width, height: height + 100 });
  await page.waitForTimeout(60);
  const taller = await titleSize(page);
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(60);
  rows.push(`${name.padEnd(10)} geladen ${start}px, 100 px höher ${taller}px, zurück ${await titleSize(page)}px`);
  await resizeAndCompare(page, name, width, height, START);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
  await resizeAndCompare(page, `${name} gescrollt`, width, height, START);

  // Drehen: danach muss alles so aussehen, als wäre die Seite in diesem Format geöffnet worden
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  for (const [w, h] of [[height, width], [width, height]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(700);
    const fresh = await open(w, h);
    const [turned, expected] = [await measure(page, START.slice(0, 7)), await measure(fresh, START.slice(0, 7))];
    for (const selector of Object.keys(expected)) {
      if (turned[selector] !== expected[selector]) problems.push(`${name} gedreht auf ${w} x ${h}: ${selector} ist „${turned[selector]}“ statt „${expected[selector]}“`);
    }
    if (w > h) await resizeAndCompare(fresh, `${w} x ${h} quer`, w, h, START);
    await fresh.context().close();
  }

  await page.locator(".streifen .bild").first().click();
  await page.waitForTimeout(700);
  await resizeAndCompare(page, `${name} Galerie`, width, height, GALLERY);
  await page.context().close();

  const gate = await open(width, height, { gate: true });
  await resizeAndCompare(gate, `${name} Tor`, width, height, GATE);
  await gate.context().close();
}

async function subpage(path, [width, height]) {
  const page = await open(width, height, { path });
  await resizeAndCompare(page, `${path} ${width} x ${height}`, width, height, SUBPAGES[path]);
  await page.context().close();
}

// Am PC mit Maus wächst der Hero weiter mit der Fensterhöhe
async function desktop() {
  const page = await open(1440, 900, { touch: false });
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.waitForTimeout(700);
  const fresh = await open(1440, 760, { touch: false });
  const [turned, expected] = [await measure(page, START.slice(0, 7)), await measure(fresh, START.slice(0, 7))];
  if (JSON.stringify(turned) !== JSON.stringify(expected)) problems.push("PC 1440: Hero passt sich der neuen Fensterhöhe nicht an.");
  await page.context().close();
  await fresh.context().close();
}

const queue = [...PHONES.map((size) => () => phone(size)), ...Object.keys(SUBPAGES).flatMap((path) => [[360, 640], [393, 745]].map((size) => () => subpage(path, size))), desktop];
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
  console.log(`\n✓ Höhentest bestanden: ${PHONES.length} Handygrößen, Einstieg, Tor, Galerie, Unterseiten und Drehen`);
}
