// Schreibt Kopf, Menü, Fuß, Banner, Galerie, Inhaltsverzeichnis und modulepreload-Zeilen in alle Seiten.
//   node tools/bausteine.mjs          schreibt public/*.html neu
//   node tools/bausteine.mjs --check  meldet nur, was nicht mehr passt (läuft in tools/check.mjs mit)
// In den Seiten steht alles zwischen <!-- bau:NAME --> und <!-- /bau:NAME -->. Nie dort ändern, sondern
// in tools/bausteine/ (Bilder und Beschreibungen: public/js/modules/config.js).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { posix } from "node:path";

const ROOT = new URL("../", import.meta.url).pathname;
const read = (path) => readFileSync(ROOT + path, "utf8");
const { GALLERY, GALLERY_ORDER } = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(read("public/js/modules/config.js")));

const teil = (name) => read(`tools/bausteine/${name}.html`).trimEnd();
const jahre = Object.keys(GALLERY).sort((a, b) => b - a);

function bild(id) {
  const [jahr, nr] = id.split("-");
  const alt = GALLERY[jahr][nr - 1];
  return `<a class="bild" href="/images/galerie/${id}.webp" data-bild="${id}"><img src="/images/galerie/${id}.webp" alt="${alt}" width="600" height="800" loading="lazy" decoding="async"></a>`;
}

// Anordnung am PC, damit möglichst kein Loch bleibt: bei 5, 9, 13 Bildern ein großes und lauter kleine, bei 4, 8 Viererreihen, sonst Dreierreihen
const reihe = (anzahl) => anzahl >= 5 && anzahl % 4 === 1 ? " mit-gross" : anzahl % 4 === 0 ? " zu-viert" : "";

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
    return seite === "index" ? html.replace('class="fuss-logo" href="/" aria-label="Schattenschreck, zur Startseite"', 'class="fuss-logo" href="#top" aria-label="Schattenschreck, zum Seitenanfang"') : html;
  },
  lichtkasten: () => teil("lichtkasten"),
  streifen: (seite, html, auswahl) => auswahl.split(" ").map((id) => `                    <li>${bild(id)}</li>`).join("\n"),
  galerie: () => jahre.map((jahr) => `            <section class="jahrgang" id="jahr-${jahr}" aria-labelledby="titel-${jahr}">
                <div class="jahrgang-kopf">
                    <h2 id="titel-${jahr}">${jahr}</h2>
                    <p>${GALLERY[jahr].length} Bilder</p>
                </div>
                <div class="jahrgang-bilder${reihe(GALLERY[jahr].length)}">
${GALLERY_ORDER[jahr].map((nr) => `                    ${bild(`${jahr}-${nr}`)}`).join("\n")}
                </div>
            </section>`).join("\n"),
  // Inhaltsverzeichnis aus den Zwischenüberschriften: am Handy zum Aufklappen, am PC als feste Spalte
  verzeichnis: (seite, html) => {
    const punkte = [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(([, id, text]) => `                    <li><a href="#${id}">${text.replace(/\s+/g, " ").trim()}</a></li>`).join("\n");
    const liste = `<ul>\n${punkte}\n                </ul>`;
    return `            <details class="verzeichnis verzeichnis-handy">
                <summary>Inhalt</summary>
                ${liste}
            </details>
            <nav class="verzeichnis verzeichnis-pc" aria-label="Inhalt">
                ${liste}
            </nav>`;
  },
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
