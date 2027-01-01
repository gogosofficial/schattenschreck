// Schreibt Kopf, Menü, Fuß, Banner, Galerie und modulepreload-Zeilen in alle Seiten.
//   node tools/bausteine.mjs          schreibt public/*.html neu
//   node tools/bausteine.mjs --check  meldet nur, was nicht mehr passt (läuft in tools/check.mjs mit)
// In den Seiten steht alles zwischen <!-- bau:NAME --> und <!-- /bau:NAME -->. Nie dort ändern, sondern
// in tools/bausteine/ (Bilder und Beschreibungen: public/js/modules/config.js).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { posix } from "node:path";

const ROOT = new URL("../", import.meta.url).pathname;
const read = (path) => readFileSync(ROOT + path, "utf8");
const { GALLERY } = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(read("public/js/modules/config.js")));

const teil = (name) => read(`tools/bausteine/${name}.html`).trimEnd();
const jahre = Object.keys(GALLERY).sort((a, b) => b - a);

function bild(id, zusatz = "") {
  const [jahr, nr] = id.split("-");
  const alt = GALLERY[jahr][nr - 1];
  return `<a class="bild" href="/images/galerie/${id}.webp" data-bild="${id}"><img src="/images/galerie/${id}.webp" alt="${alt}" width="600" height="800" loading="lazy" decoding="async">${zusatz}</a>`;
}

function module(entry) {
  const seen = new Set();
  (function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    for (const [, next] of read("public" + file).matchAll(/^\s*(?:import|export)\s[^;"'()]*?["'](\.[^"']+)["']/gm)) visit(posix.join(posix.dirname(file), next));
  })(entry);
  return [...seen].map((f) => `    <link rel="modulepreload" href="${f}">`).join("\n");
}

const BAUSTEINE = {
  kopfdaten: () => teil("kopfdaten"),
  module: (seite, html) => module(html.match(/<script type="module" src="([^"]+)"/)[1]),
  kopf: (seite) => {
    let html = teil("kopf").replaceAll(`href="/${seite}"`, `href="/${seite}" aria-current="page"`);
    // Auf der Startseite springt das Logo nach oben, statt neu zu laden (sonst käme das Tor noch einmal)
    if (seite === "index") html = html.replace('href="/" aria-label="Schattenschreck, zur Startseite"', 'href="#top" aria-label="Schattenschreck, zum Seitenanfang"').replaceAll('"/#newsletter"', '"#newsletter"');
    return html;
  },
  fuss: (seite) => {
    const html = teil("fuss").replaceAll(`href="/${seite}"`, `href="/${seite}" aria-current="page"`);
    // Auf der Startseite stehen WhatsApp und Instagram direkt darüber schon groß
    if (seite === "index") return html.replace(/ *<!-- kanaele -->[\s\S]*?<!-- \/kanaele -->\n/, "").replace('class="fuss-logo" href="/" aria-label="Schattenschreck, zur Startseite"', 'class="fuss-logo" href="#top" aria-label="Schattenschreck, zum Seitenanfang"');
    return html.replace(/ *<!-- \/?kanaele -->\n/g, "");
  },
  lichtkasten: () => teil("lichtkasten"),
  streifen: (seite, html, auswahl) => auswahl.split(" ").map((id) => `                    <li>${bild(id, `<span class="bild-jahr" aria-hidden="true">${id.slice(0, 4)}</span>`)}</li>`).join("\n"),
  galerie: () => jahre.map((jahr) => `            <section class="jahrgang jahrgang-${jahr}" id="jahr-${jahr}" aria-labelledby="titel-${jahr}">
                <h2 id="titel-${jahr}">${jahr}</h2>
                <div class="jahrgang-bilder">
${GALLERY[jahr].map((_, i) => `                    ${bild(`${jahr}-${i + 1}`)}`).join("\n")}
                </div>
            </section>`).join("\n"),
};

export function bauen() {
  const geaendert = [];
  for (const file of readdirSync(ROOT + "public").filter((f) => f.endsWith(".html"))) {
    const alt = read("public/" + file);
    const neu = alt.replace(/([ \t]*<!-- bau:(\w+)(?: ([^>]*?))? -->)[\s\S]*?([ \t]*<!-- \/bau:\2 -->)/g, (_, start, name, werte, ende) =>
      `${start}\n${BAUSTEINE[name](file.replace(".html", ""), alt, werte)}\n${ende}`);
    if (neu !== alt) geaendert.push([file, neu]);
  }
  return geaendert;
}

if (process.argv[1]?.endsWith("bausteine.mjs")) {
  const geaendert = bauen();
  if (process.argv.includes("--check")) {
    if (geaendert.length) { console.error("✗ Nicht aktuell: " + geaendert.map(([f]) => f).join(", ") + ". Bitte node tools/bausteine.mjs ausführen."); process.exit(1); }
  } else {
    for (const [file, html] of geaendert) writeFileSync(ROOT + "public/" + file, html);
  }
  console.log(geaendert.length ? `✓ Neu geschrieben: ${geaendert.map(([f]) => f).join(", ")}` : "✓ Alle Bausteine aktuell");
}
