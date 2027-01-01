// Benutzung:  node tools/check.mjs
// Prüft ohne Abhängigkeiten, ob
//   1. Datum, Uhrzeit und Ort des Events überall zusammenpassen (Quelle: public/js/modules/config.js),
//   2. interne Links, Anker, Bilder, Skripte und Styles existieren,
//   3. im CSS keine Fensterhöhe steht, die am Handy mit der Adressleiste springt (siehe tools/hoehentest.mjs),
//   4. die Galerie zu den Bilddateien und Texten passt,
//   5. Kopf, Fuß und Galerie auf allen Seiten dem Stand aus tools/bausteine/ entsprechen,
//   6. der volle Name nur im Impressum und im Datenschutz steht.
// Läuft bei jedem Push als GitHub Action (.github/workflows/check.yml).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { bauen } from "./bausteine.mjs";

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
const { EVENT_CONFIG, GALLERY } =
  await import("data:text/javascript;charset=utf-8," + encodeURIComponent(read(CONFIG)));

const publicFiles = listFiles("public");
const htmlFiles = publicFiles.filter((f) => f.endsWith(".html"));
const index = read("public/index.html");
const dashboard = read("functions/dashboard.js");

/* ---------- 1. Eventdaten ---------- */
const start = new Date(EVENT_CONFIG.startIso);
const berlin = (date, options) => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", ...options }).format(date);
const isoDay = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(date);
const time = (date) => berlin(date, { hour: "2-digit", minute: "2-digit" });

const E = {
  year: isoDay(start).slice(0, 4),
  iso: isoDay(start),
  long: berlin(start, { day: "numeric", month: "long", year: "numeric" }),
  short: berlin(start, { day: "2-digit", month: "2-digit", year: "numeric" }),
  weekday: berlin(start, { weekday: "long" }),
  from: time(start),
  since: `ab ${time(start)} Uhr`,
  place: EVENT_CONFIG.place,
};

expect(EVENT_CONFIG.startIso.slice(11, 16) === E.from, CONFIG, "startIso hat den falschen Zeitzonen-Versatz (Sommer-/Winterzeit).");

// Text ohne Tags, zusätzlich zum Quelltext
const plain = (html) => html + " " + html.replace(/&nbsp;/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
const mustContain = (file, content, texts) =>
  texts.forEach((t) => expect(plain(content).includes(t), file, `„${t}“ fehlt (passt nicht zu ${CONFIG}).`));

const besuch = read("public/besuch.html");
mustContain("public/index.html", index, [
  `${E.weekday}, ${E.long}`, `${E.weekday}, ${E.short}`, E.since, E.place,
  `<time datetime="${E.iso}">`, `<time datetime="${E.from}">`, `Schattenschreck ${E.year}`,
]);
mustContain("public/besuch.html", besuch, [
  `${E.weekday}, ${E.long}`, `${E.weekday}, ${E.short}, ${E.since} in ${E.place}`,
  `<time datetime="${E.iso}">`, `<time datetime="${E.from}">`, `/schattenschreck-${E.year}.ics`,
]);
mustContain("tools/bausteine/kopf.html", read("tools/bausteine/kopf.html"), [E.short, E.since, E.place]);
mustContain("functions/dashboard.js", dashboard, [`${E.weekday}, ${E.short} · ${E.since} · ${E.place}`]);
mustContain("email-templates/willkommen.html", read("email-templates/willkommen.html"), [`${E.weekday}, ${E.long}`, `${E.since} in ${E.place}`]);
mustContain("email-templates/doi-bestaetigung.html", read("email-templates/doi-bestaetigung.html"), [E.place, "{{ doubleoptin }}"]);
mustContain("README.md", read("README.md"), [E.short, E.since, E.place]);

// Strukturierte Daten
let foundEvent = false;
for (const [, json] of index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
  let data = {};
  try { data = JSON.parse(json); } catch (err) { problem("public/index.html", `JSON-LD ist kein gültiges JSON (${err.message}).`); }
  if (data["@type"] !== "Event") continue;
  expect(+new Date(data.startDate) === +start, "public/index.html", "JSON-LD startDate passt nicht.");
  expect(!data.endDate && !data.doorTime, "public/index.html", "JSON-LD nennt eine Endzeit oder Einlasszeit, es gibt aber nur einen Beginn.");
  expect(data.location?.name === E.place && data.location?.address?.addressLocality === E.place, "public/index.html", "JSON-LD location passt nicht.");
  foundEvent = true;
}

expect(foundEvent, "public/index.html", "JSON-LD zum Event fehlt.");

// Team-Dashboard: gleicher Beginn, internes Ende am selben Tag
const dashConst = (name) => new Date(dashboard.match(new RegExp(`const ${name} = "([^"]+)"`))?.[1]);
expect(+dashConst("EVENT_START") === +start, "functions/dashboard.js", "EVENT_START passt nicht.");
expect(dashConst("EVENT_END") > start && isoDay(dashConst("EVENT_END")) === E.iso, "functions/dashboard.js", "EVENT_END passt nicht.");

// Kalenderdatei
const icsPath = `public/schattenschreck-${E.year}.ics`;
if (!existsSync(join(ROOT, icsPath))) {
  problem(icsPath, "Kalenderdatei fehlt.");
} else {
  const ics = read(icsPath);
  const utc = (date) => date.toISOString().replace(/[-:]|\.\d+/g, "");
  mustContain(icsPath, ics, [`DTSTART:${utc(start)}`, `LOCATION:${E.place}`, E.since, `Schattenschreck ${E.year}`]);
  expect(!ics.includes("DTEND") && !ics.includes("DURATION"), icsPath, "nennt eine Endzeit, es gibt aber keine.");
  expect(!/[^\r]\n/.test(ics), icsPath, "braucht Windows-Zeilenenden (CRLF), sonst lehnen manche Kalender sie ab.");
}

// Merker „von einer Unterseite“: Alle Unterseiten setzen ihn, die Startseite liest ihn, der Datenschutztext nennt ihn
const SUBPAGE_SCRIPT = "public/js/unterseite.js";
const marker = read(SUBPAGE_SCRIPT).match(/setItem\("([^"]+)"/)?.[1];
expect(marker, SUBPAGE_SCRIPT, "Name des Merkers nicht gefunden.");
mustContainMarker("public/js/intro-preflight.js", `"${marker}"`);
mustContainMarker("public/datenschutz.html", `<code>${marker}</code>`);
for (const file of htmlFiles.filter((f) => f !== "public/login.html")) {
  expect(read(file).includes('<script src="/js/fenster.js"></script>'), file, "fenster.js fehlt im <head> (Fensterhöhe, Menü).");
}
for (const file of [...htmlFiles, "functions/dashboard.js"]) {
  const has = read(file).includes('<script src="/js/unterseite.js"></script>');
  if (file === "public/index.html") expect(!has, file, "unterseite.js gehört nur auf Unterseiten.");
  else expect(has, file, "unterseite.js fehlt im <head>, sonst kommt beim Zurückgehen das Tor noch einmal.");
}
function mustContainMarker(file, text) {
  expect(read(file).replaceAll("<wbr>", "").includes(text), file, `„${text}“ fehlt (passt nicht zu ${SUBPAGE_SCRIPT}).`);
}

// Kein anderes ausgeschriebenes Datum, keine andere Uhrzeit und kein „Einlass“ stehen gelassen? („Stand: …“ im Datenschutz ist ausgenommen)
const visibleFiles = [...htmlFiles, "functions/dashboard.js", ...listFiles("email-templates"), ...listFiles("tools/bausteine"), ...publicFiles.filter((f) => f.endsWith(".js") || f.endsWith(".ics"))];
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
    expect([E.iso, E.from].includes(found), file, `<time datetime="${found}"> passt nicht zum Event.`);
  }
  for (const [found, time] of text.matchAll(/\b(\d{1,2}(?::\d{2})?)(?: bis | ?[–-] ?\d{1,2}(?::\d{2})?)? Uhr\b/g)) {
    expect(time === E.from && !/bis|[–-]/.test(found), file, `Uhrzeit „${found}“ statt „${E.since}“.`);
  }
  expect(!/Einlass/.test(text), file, "„Einlass“ gibt es nicht mehr, es heißt „ab … Uhr“.");
  // Der frühere Ort darf nur in Sätzen stehen, die klar von früher oder vom Umzug handeln
  const former = EVENT_CONFIG.formerPlace;
  const sentences = text.replace(/formerPlace: "[^"]+"/, "").replace(/<(?!meta)[^>]+>/g, " ").split(/[.!?<>\n"]/).filter((t) => t.includes(former));
  for (const sentence of sentences) {
    expect(/früher|alte|letzte Nacht|standen|stehst gerade|Plakat|zu klein|noch in|Nicht mehr|Vier Jahre|Vier Nächte|[Aa]us Wardersee|[Aa]ngefangen in Wardersee|von Wardersee|Halloween Wardersee|2023|nach Bad Segeberg/.test(sentence), file,
      `„${sentence.trim()}“: ${former} muss als früherer Ort erkennbar sein.`);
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

/* ---------- 3. Feste Fensterhöhe ---------- */
for (const name of ["grundlagen", "bausteine", "start", "intro", "seiten"]) {
  const file = `public/css/${name}.css`;
  // Erlaubt sind nur die Startwerte in grundlagen.css 
  const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/--(?:vh|svh|dvh)-100: 100[sd]?vh;|@supports \(height: 100svh\)/g, "");
  for (const [found] of css.matchAll(/[\d.]+[sdl]?v(?:h|min|max|b)\b|@media[^{]*(?:height|aspect-ratio)\s*:[^{]*/g)) {
    problem(file, `„${found.trim()}“ springt am Handy, wenn die Adressleiste ein- oder ausklappt. Stattdessen --vh-100, --svh-100, --dvh-100 oder die Klasse is-h560 nehmen (js/fenster.js).`);
  }
}

/* ---------- 4. Galerie ---------- */
const galleryFiles = publicFiles.filter((f) => f.startsWith("public/images/galerie/")).map((f) => posix.basename(f));
const expectedImages = new Set();
let total = 0;
for (const [year, images] of Object.entries(GALLERY)) {
  images.forEach((alt, i) => {
    expect(typeof alt === "string" && alt.trim().length >= 10 && !/^Bild \d/.test(alt), CONFIG, `Galerie ${year}: Bild ${i + 1} braucht eine richtige Beschreibung.`);
    const name = `${year}-${i + 1}.webp`;
    expectedImages.add(name);
    expect(galleryFiles.includes(name), CONFIG, `Galerie ${year}: ${images.length} Beschreibungen, aber ${name} fehlt.`);
  });
  total += images.length;
}
galleryFiles.filter((f) => !expectedImages.has(f))
  .forEach((f) => problem(`public/images/galerie/${f}`, "Bild wird in der Galerie nicht gezeigt (Beschreibung in config.js ergänzen?)."));

const totalText = index.match(/Alle (\d+) Bilder ansehen/);
expect(totalText && Number(totalText[1]) === total, "public/index.html", `Button „Alle … Bilder ansehen“ muss ${total} nennen.`);
expect(read("public/galerie.html").includes(`${total} Bilder`), "public/galerie.html", `muss ${total} Bilder nennen.`);

/* ---------- 6. Voller Name ---------- */
const lastName = read("public/impressum.html").match(/(\S+)<br>\s*[^<]+\d+<br>/)?.[1];
expect(lastName, "public/impressum.html", "Name über der Anschrift nicht gefunden.");
for (const file of [...new Set([...publicFiles.filter((f) => /\.(html|js|css|ics|txt|xml|webmanifest)$/.test(f)), ...["functions", "lib", "email-templates", "docs", "tools"].flatMap(listFiles).filter((f) => /\.(js|mjs|html|md|py|sql)$/.test(f)), "README.md", "CLAUDE.md"])]) {
  if (!/public\/(impressum|datenschutz)\.html/.test(file)) expect(!read(file).includes(lastName), file, "Der volle Name ist nur für Impressum und Datenschutz freigegeben.");
}

/* ---------- 5. Bausteine ---------- */
for (const [file] of bauen()) problem(`public/${file}`, "Kopf, Fuß, Galerie oder modulepreload sind nicht aktuell. Bitte node tools/bausteine.mjs ausführen.");
for (const file of htmlFiles.filter((f) => f !== "public/login.html")) {
  for (const name of ["kopfdaten", "module", "kopf", "fuss"]) expect(read(file).includes(`<!-- bau:${name} -->`), file, `Baustein „${name}“ fehlt.`);
  const html = read(file);
  expect(html.match(/<h1\b/g)?.length === 1, file, "braucht genau eine <h1>.");
  expect(/<meta name="robots" content="noindex/.test(html) || html.includes(`<link rel="canonical" href="${ORIGIN}/${posix.basename(file, ".html").replace("index", "")}">`), file, "Canonical fehlt oder passt nicht.");
}

/* ---------- Ergebnis ---------- */
if (problems.length) {
  console.error(`✗ ${problems.length} Problem${problems.length === 1 ? "" : "e"} gefunden:\n`);
  for (const p of [...new Set(problems)]) console.error("  • " + p);
  process.exit(1);
}
console.log(`✓ Alles passt: ${E.weekday}, ${E.long}, ${E.since}, ${E.place} · ${pages.length} Seiten/Vorlagen · ${usedModules.size} JS-Module · ${total} Galerie-Bilder`);
