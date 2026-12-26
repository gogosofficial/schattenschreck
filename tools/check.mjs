// Benutzung:  node tools/check.mjs
// Prüft ohne Abhängigkeiten, ob
//   1. Datum und Zeiten des Events überall zusammenpassen (Quelle: public/js/modules/config.js),
//   2. interne Links, Anker, Bilder, Skripte und Styles existieren,
//   3. keine Seite ein Bild, eine Schrift, CSS oder ein Skript von außen lädt (Ausnahme: Google Tag Manager nach Einwilligung),
//   4. im CSS der Startseite keine Fensterhöhe steht, die am Handy mit der Adressleiste springt (siehe tools/hoehentest.mjs),
//   5. die Galerie-Anzahl zu den Bilddateien und Texten passt.
// Läuft bei jedem Push als GitHub Action (.github/workflows/check.yml).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUB = join(ROOT, "public");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const listFiles = (dir) => readdirSync(join(ROOT, dir), { recursive: true })
  .map((f) => posix.join(dir, String(f).replaceAll("\\", "/")))
  .filter((f) => statSync(join(ROOT, f)).isFile());

const problems = [];
const problem = (file, text) => problems.push(`${file}: ${text}`);
const expect = (ok, file, text) => { if (!ok) problem(file, text); };

// config.js hat keine Importe und lässt sich deshalb direkt als Modul laden
const CONFIG = "public/js/modules/config.js";
const { EVENT_CONFIG, GALLERY_SOURCE } =
  await import("data:text/javascript;charset=utf-8," + encodeURIComponent(read(CONFIG)));

const publicFiles = listFiles("public");
const htmlFiles = publicFiles.filter((f) => f.endsWith(".html"));
const index = read("public/index.html");
const dashboard = read("functions/dashboard.js");

/* ---------- 1. Eventdaten ---------- */
const start = new Date(EVENT_CONFIG.startIso);
const end = new Date(EVENT_CONFIG.lastEntryIso);
const berlin = (date, options) => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", ...options }).format(date);
const isoDay = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(date);
const time = (date) => berlin(date, { hour: "2-digit", minute: "2-digit" });
const hour = (date) => String(Number(time(date).slice(0, 2)));

const E = {
  year: isoDay(start).slice(0, 4),
  iso: isoDay(start),
  long: berlin(start, { day: "numeric", month: "long", year: "numeric" }),
  short: berlin(start, { day: "2-digit", month: "2-digit", year: "numeric" }),
  weekday: berlin(start, { weekday: "long" }),
  from: time(start),
  to: time(end),
  span: `${hour(start)} bis ${hour(end)} Uhr`,
};

expect(start < end, CONFIG, "startIso muss vor lastEntryIso liegen.");
expect(E.iso === isoDay(end), CONFIG, "startIso und lastEntryIso liegen nicht am selben Tag.");
for (const key of ["startIso", "lastEntryIso"]) {
  const value = EVENT_CONFIG[key];
  expect(value.slice(11, 16) === time(new Date(value)), CONFIG, `${key} hat den falschen Zeitzonen-Versatz (Sommer-/Winterzeit).`);
}

const mustContain = (file, content, texts) =>
  texts.forEach((t) => expect(content.includes(t), file, `„${t}“ fehlt (passt nicht zu ${CONFIG}).`));

mustContain("public/index.html", index, [
  `${E.weekday}, ${E.long}`, `${E.weekday}, ${E.short}`, E.span,
  `<time datetime="${E.iso}">`, `<time datetime="${E.from}">`, `<time datetime="${E.to}">`,
  `Schattenschreck ${E.year}`, `/schattenschreck-${E.year}.ics`,
]);
mustContain("public/404.html", read("public/404.html"), [E.long]);
mustContain("functions/dashboard.js", dashboard, [`${E.weekday}, ${E.short}`, `${E.from}–${E.to} Uhr`]);
mustContain("README.md", read("README.md"), [E.short]);

// Strukturierte Daten
for (const [, json] of index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
  let data = {};
  try { data = JSON.parse(json); } catch (err) { problem("public/index.html", `JSON-LD ist kein gültiges JSON (${err.message}).`); }
  if (data["@type"] !== "Event") continue;
  expect(+new Date(data.startDate) === +start, "public/index.html", "JSON-LD startDate passt nicht.");
  expect(+new Date(data.doorTime) === +start, "public/index.html", "JSON-LD doorTime passt nicht.");
  expect(+new Date(data.endDate) === +end, "public/index.html", "JSON-LD endDate passt nicht.");
}

// Team-Dashboard: gleicher Beginn, Ende am selben Tag (darf nach dem letzten Einlass liegen)
const dashConst = (name) => new Date(dashboard.match(new RegExp(`const ${name} = "([^"]+)"`))?.[1]);
expect(+dashConst("EVENT_START") === +start, "functions/dashboard.js", "EVENT_START passt nicht.");
expect(dashConst("EVENT_END") >= end && isoDay(dashConst("EVENT_END")) === E.iso, "functions/dashboard.js", "EVENT_END passt nicht.");

// Kalenderdatei
const icsPath = `public/schattenschreck-${E.year}.ics`;
if (!existsSync(join(ROOT, icsPath))) {
  problem(icsPath, "Kalenderdatei fehlt.");
} else {
  const ics = read(icsPath);
  const utc = (date) => date.toISOString().replace(/[-:]|\.\d+/g, "");
  mustContain(icsPath, ics, [`DTSTART:${utc(start)}`, `DTEND:${utc(end)}`, `Einlass ${E.span}`, `Schattenschreck ${E.year}`]);
}

// Merker „von einer Unterseite“: Alle Unterseiten setzen ihn, die Startseite liest ihn, der Datenschutztext nennt ihn
const SUBPAGE_SCRIPT = "public/js/unterseite.js";
const marker = read(SUBPAGE_SCRIPT).match(/setItem\("([^"]+)"/)?.[1];
expect(marker, SUBPAGE_SCRIPT, "Name des Merkers nicht gefunden.");
mustContainMarker("public/js/intro-preflight.js", `"${marker}"`);
mustContainMarker("public/datenschutz.html", `<code>${marker}</code>`);
for (const file of [...htmlFiles, "functions/dashboard.js"]) {
  const has = read(file).includes('<script src="/js/unterseite.js"></script>');
  if (file === "public/index.html") expect(!has, file, "unterseite.js gehört nur auf Unterseiten.");
  else expect(has, file, "unterseite.js fehlt im <head>, sonst kommt beim Zurückgehen das Intro noch einmal.");
}
function mustContainMarker(file, text) {
  expect(read(file).includes(text), file, `„${text}“ fehlt (passt nicht zu ${SUBPAGE_SCRIPT}).`);
}

// Kein anderes ausgeschriebenes Datum und keine andere Einlasszeit stehen gelassen? („Stand: …“ im Datenschutz ist ausgenommen)
const visibleFiles = [...htmlFiles, "functions/dashboard.js", ...listFiles("email-templates")];
const MONTHS = "Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember";
for (const file of visibleFiles) {
  const text = read(file).replace(/&nbsp;/g, " ");
  for (const [found] of text.matchAll(new RegExp(`(?<!Stand: |\\d)\\d{1,2}\\. (?:${MONTHS}) \\d{4}`, "g"))) {
    expect(found === E.long, file, `Datum „${found}“ statt „${E.long}“.`);
  }
  for (const [found] of text.matchAll(/\b\d{2}\.\d{2}\.\d{4}\b/g)) {
    expect(found === E.short, file, `Datum „${found}“ statt „${E.short}“.`);
  }
  for (const [, found] of text.matchAll(/<time datetime="([^"]+)"/g)) {
    expect([E.iso, E.from, E.to].includes(found), file, `<time datetime="${found}"> passt nicht zum Event.`);
  }
  for (const [found, a, b] of text.matchAll(/Einlass (\d{1,2})(?::00)? ?(?:bis|–|-) ?(\d{1,2})(?::00)? Uhr/g)) {
    expect(a === hour(start) && b === hour(end), file, `„${found}“ passt nicht zu ${E.span}.`);
  }
}

/* ---------- 2. Interne Links, Bilder, Skripte ---------- */
const ORIGIN = index.match(/<link rel="canonical" href="(https:\/\/[^/"]+)/)[1];
const FUNCTION_ROUTES = listFiles("functions").map((f) => "/" + f.replace(/^functions\//, "").replace(/(\/index)?\.js$/, ""));
const REDIRECTS = read("public/_redirects").split("\n").filter((l) => l.startsWith("/")).map((l) => l.trim().split(/\s+/));

// Pfad einer URL → Datei in public/ (Cloudflare Pages liefert /seite aus seite.html aus)
function resolvePath(pathname) {
  const clean = decodeURIComponent(pathname);
  const candidates = clean.endsWith("/") ? [clean + "index.html"] : [clean, clean + ".html", clean + "/index.html"];
  return candidates.find((c) => existsSync(join(PUB, c)) && statSync(join(PUB, c)).isFile()) || null;
}

const idsOf = (html) => new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]));

function checkUrl(file, url, base = "/") {
  const full = new URL(url.replaceAll("&amp;", "&"), ORIGIN + base);
  if (full.origin !== ORIGIN) return;
  if (FUNCTION_ROUTES.includes(full.pathname) || REDIRECTS.some(([from]) => from === full.pathname)) return;
  const target = resolvePath(full.pathname);
  if (!target) return problem(file, `Ziel von „${url}“ existiert nicht.`);
  if (full.hash.length > 1 && target.endsWith(".html")) {
    expect(idsOf(readFileSync(join(PUB, target), "utf8")).has(full.hash.slice(1)), file, `Anker „${url}“ existiert nicht.`);
  }
}

const pages = [
  ...htmlFiles.map((f) => [f, "/" + f.replace(/^public\//, "").replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "")]),
  ["functions/dashboard.js", "/dashboard"],
  ...listFiles("email-templates").map((f) => [f, null]),
];
for (const [file, base] of pages) {
  const html = read(file).replace(/<!--(?!\[if)[\s\S]*?-->/g, "");
  if (base === "/dashboard") {
    const ids = idsOf(html);
    for (const [, id] of html.matchAll(/href="#([^"$]+)"/g)) expect(ids.has(id), file, `Anker „#${id}“ existiert nicht.`);
  }
  for (const [, , url] of html.matchAll(/\s(href|src|action|content)="([^"]*)"/g)) {
    if (url.includes("${") || url.includes("{{") || /^(mailto|tel|data):/.test(url)) continue;
    const absolute = url.startsWith(ORIGIN);
    if (absolute || (base && (url.startsWith("/") || (url.length > 1 && url.startsWith("#") && base !== "/dashboard" && !/^#[0-9a-f]{3,8}$/i.test(url))))) {
      checkUrl(file, url, base || "/");
    }
  }
  // Content-Security-Policy (_headers) blockiert Inline-Code auf den statischen Seiten
  if (htmlFiles.includes(file)) {
    expect(!/<style\b/i.test(html), file, "<style> wird von der CSP blockiert, bitte in public/css/ auslagern.");
    expect(!/<[^>]+\sstyle="/i.test(html), file, "style-Attribut wird von der CSP blockiert.");
    expect(!/<[^>]+\son[a-z]+=/i.test(html), file, "on…-Attribut wird von der CSP blockiert, bitte Event-Listener nutzen.");
    expect(!/<script(?![^>]*(?:\ssrc=|application\/ld\+json))[^>]*>/i.test(html), file, "Inline-Skript wird von der CSP blockiert.");
  }
  const ids = Array.from(html.matchAll(/\sid="([^"$]+)"/g), (m) => m[1]);
  for (const id of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) problem(file, `id="${id}" kommt mehrfach vor.`);
}

for (const [from, to] of REDIRECTS) checkUrl("public/_redirects", to, from);
for (const file of publicFiles.filter((f) => f.endsWith(".css") || f.endsWith(".html"))) {
  for (const [, url] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (!/^(data:|#)/.test(url)) checkUrl(file, url, "/" + relative(PUB, join(ROOT, file)).replaceAll("\\", "/"));
  }
}
for (const icon of JSON.parse(read("public/site.webmanifest")).icons || []) checkUrl("public/site.webmanifest", icon.src);
for (const [, url] of read("public/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)) checkUrl("public/sitemap.xml", url);
for (const [, url] of index.matchAll(/"(https:\/\/[^"]+)"/g)) checkUrl("public/index.html (JSON-LD/Meta)", url);

// ES-Module: Importe existieren, sind nicht zirkulär und werden vollständig per modulepreload geladen
const importsOf = (file) => Array.from(read(file).matchAll(/^\s*(?:import|export)\s[^;"'()]*?["'](\.[^"']+)["']/gm),
  (m) => posix.join(posix.dirname(file), m[1]));
function moduleGraph(entry) {
  const seen = new Set();
  (function visit(file, trail) {
    if (trail.includes(file)) return problem(file, `zirkulärer Import (${[...trail, file].map((f) => posix.basename(f)).join(" → ")}).`);
    if (seen.has(file)) return;
    if (!existsSync(join(ROOT, file))) return problem(trail.at(-1) || entry, `importiert ${file}, die Datei existiert nicht.`);
    seen.add(file);
    importsOf(file).forEach((next) => visit(next, [...trail, file]));
  })(entry, []);
  return seen;
}
const usedModules = new Set();
for (const file of htmlFiles) {
  const html = read(file);
  const needed = new Set();
  for (const [, src] of html.matchAll(/<script type="module" src="([^"]+)"/g)) {
    moduleGraph("public" + src).forEach((f) => { needed.add(f.replace(/^public/, "")); usedModules.add(f); });
  }
  const preloaded = new Set(Array.from(html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g), (m) => m[1]));
  needed.forEach((f) => expect(preloaded.has(f), file, `modulepreload für ${f} fehlt.`));
  preloaded.forEach((f) => expect(needed.has(f), file, `modulepreload für ${f} wird nicht gebraucht.`));
}
publicFiles.filter((f) => f.startsWith("public/js/modules/"))
  .forEach((f) => expect(usedModules.has(f), f, "Modul wird nirgends importiert."));

/* ---------- 3. Nichts von außen laden ---------- */
const isExternal = (url) => /^(https?:)?\/\//i.test(url.trim());
const GTM = "https://www.googletagmanager.com/"; // Lädt nur js/modules/consent.js und nur nach Einwilligung
for (const file of [...htmlFiles, "functions/dashboard.js"]) {
  const html = read(file).replace(/<!--[\s\S]*?-->/g, "");
  for (const [tag, name] of html.matchAll(/<(img|script|iframe|source|video|audio|embed|object|input|image|use|link)\b[^>]*>/gi)) {
    if (name.toLowerCase() === "link" && /\srel="canonical"/.test(tag)) continue;
    for (const [, attr, value] of tag.matchAll(/\s(src|srcset|imagesrcset|poster|data|href|xlink:href)=["']?([^"'>]*)/gi)) {
      const urls = /srcset/i.test(attr) ? value.split(",") : [value];
      expect(!urls.some(isExternal), file, `<${name}> lädt „${value}“ von außen. Datei bitte ins Repo legen.`);
    }
  }
}
for (const file of publicFiles.filter((f) => /\.(css|html|svg)$/.test(f))) {
  const text = read(file);
  for (const [, url] of text.matchAll(/url\(\s*["']?([^"')]+)/g)) expect(!isExternal(url), file, `url(${url}) lädt von außen.`);
  for (const [, url] of text.matchAll(/@import\s+(?:url\()?["']?([^"');]+)/g)) expect(!isExternal(url), file, `@import ${url} lädt von außen.`);
  if (file.endsWith(".svg")) {
    for (const [, url] of text.matchAll(/<(?:image|use|script)\b[^>]*?\shref="([^"]+)"/g)) expect(!isExternal(url), file, `lädt „${url}“ von außen.`);
  }
}
for (const file of publicFiles.filter((f) => f.endsWith(".js"))) {
  for (const [, url] of read(file).matchAll(/["'`]((?:https?:)?\/\/[^"'`\s]+)/g)) {
    expect(file === "public/js/modules/consent.js" && url.startsWith(GTM), file, `Adresse „${url}“ zeigt nach außen (erlaubt ist nur der Google Tag Manager in consent.js).`);
  }
}
for (const icon of JSON.parse(read("public/site.webmanifest")).icons || []) expect(!isExternal(icon.src), "public/site.webmanifest", `Icon „${icon.src}“ liegt außerhalb.`);
// Mails brauchen volle Adressen, aber nur von der eigenen Domain
for (const file of listFiles("email-templates")) {
  for (const [, url] of read(file).matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)) expect(url.startsWith(ORIGIN + "/"), file, `Bild „${url}“ liegt nicht auf ${ORIGIN}.`);
}

/* ---------- 4. Feste Fensterhöhe ---------- */
for (const name of ["base", "layout", "sections", "overlays", "intro", "responsive"]) {
  const file = `public/css/${name}.css`;
  const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/--stable-h: 100s?vh;|@supports \(height: 100svh\)/g, "");
  for (const [found] of css.matchAll(/[\d.]+[sdl]?v(?:h|min|max|b)\b|@media[^{]*(?:height|aspect-ratio)\s*:[^{]*/g)) {
    problem(file, `„${found.trim()}“ springt am Handy, wenn die Adressleiste ein- oder ausklappt. Stattdessen --stable-h oder die Klasse is-quer nehmen (js/intro-preflight.js).`);
  }
}

/* ---------- 4b. Ein Rot für alles ---------- */
const RED = read("public/css/base.css").match(/--red: (#[0-9a-f]{6})/)[1];
for (const file of ["public/images/brand/logo-quadrat.svg", "public/images/brand/logo-kopf.svg", "public/images/brand/logo-quer.svg", "public/favicon.svg"]) {
  expect(read(file).includes(RED), file, `benutzt nicht das Rot ${RED} aus base.css (tools/brand/build.py).`);
}

/* ---------- 5. Galerie ---------- */
const galleryFiles = publicFiles.filter((f) => f.startsWith("public/images/galerie/")).map((f) => posix.basename(f));
const expectedImages = new Set();
let total = 0;
for (const [year, { images }] of Object.entries(GALLERY_SOURCE)) {
  const count = images.length;
  images.forEach((alt, i) => expect(typeof alt === "string" && alt.trim().length >= 10 && !/^Bild \d/.test(alt), CONFIG,
    `Galerie ${year}: Bild ${i + 1} braucht eine richtige Beschreibung.`));
  total += count;
  for (let i = 1; i <= count; i++) {
    for (const ext of ["webp", "jpg"]) {
      const name = `${year}-${i}.${ext}`;
      expectedImages.add(name);
      expect(galleryFiles.includes(name), CONFIG, `Galerie ${year}: ${count} Beschreibungen, aber ${name} fehlt.`);
    }
  }
}
galleryFiles.filter((f) => !expectedImages.has(f))
  .forEach((f) => problem(`public/images/galerie/${f}`, "Bild wird in der Galerie nicht gezeigt (Beschreibung in config.js ergänzen?)."));

// Auf der Startseite steht jedes Galerie-Bild genau einmal, mit derselben Beschreibung wie in config.js
for (const [year, { images }] of Object.entries(GALLERY_SOURCE)) {
  images.forEach((alt, i) => {
    const count = index.split(`data-gallery-year="${year}" data-gallery-index="${i}"`).length - 1;
    expect(count === 1, "public/index.html", `Galerie-Bild ${year}-${i + 1} muss genau einmal vorkommen (gefunden: ${count}).`);
    expect(new RegExp(`data-gallery-index="${i}">\\s*<img src="/images/galerie/${year}-${i + 1}\\.webp" alt="${alt}"`).test(index),
      "public/index.html", `Beschreibung von ${year}-${i + 1} passt nicht zu config.js.`);
  });
  expect(index.includes(`data-year="${year}"`), "public/index.html", `Jahresauswahl für ${year} fehlt.`);
}
const years = Object.keys(GALLERY_SOURCE).map(Number).sort((a, b) => a - b);
mustContain("public/index.html", index, [`${years[0]} – ${years.at(-1)}`]);
for (const [, year] of index.matchAll(/data-gallery-year="(\d+)"/g)) {
  expect(GALLERY_SOURCE[year], "public/index.html", `Galerie-Jahr ${year} gibt es in config.js nicht.`);
}
for (const [, year, i, img] of index.matchAll(/data-gallery-year="(\d+)" data-gallery-index="(\d+)">\s*<img src="\/images\/galerie\/([\d-]+)\.webp"/g)) {
  expect(img === `${year}-${Number(i) + 1}`, "public/index.html", `Vorschaubild ${img} öffnet Bild ${year}-${Number(i) + 1}.`);
}

/* ---------- Ergebnis ---------- */
if (problems.length) {
  console.error(`✗ ${problems.length} Problem${problems.length === 1 ? "" : "e"} gefunden:\n`);
  for (const p of [...new Set(problems)]) console.error("  • " + p);
  process.exit(1);
}
console.log(`✓ Alles passt: ${E.weekday}, ${E.long}, ${E.from}–${E.to} Uhr · ${pages.length} Seiten/Vorlagen · ${usedModules.size} JS-Module · ${total} Galerie-Bilder`);
