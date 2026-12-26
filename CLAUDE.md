# Schattenschreck – Hinweise für Claude Code

Statische Website (Cloudflare Pages) in `public/`, Pages Functions in `functions/`.

## Aufbau
- Kein Framework, kein Build-Schritt, keine externen Skripte oder Schriften.
- JavaScript der Startseite: native ES-Module in `public/js/modules/`, gestartet von `public/js/main.js`. Gemeinsamer Zustand (reduceMotion, offenes Overlay, inert, Scroll-Sperre) nur in `state.js`, Overlay-Logik nur in `overlays.js`. Keine zirkulären Importe. Jedes Modul braucht eine `modulepreload`-Zeile im HTML.
- Impressum und Datenschutz sind eigene Seiten (`impressum.html`, `datenschutz.html`, Einstieg `public/js/legal.js`). Footer und Cookie-Banner stehen in allen drei Seiten: Änderungen überall nachziehen. Der Datenschutztext muss zum Code passen (Cookies, localStorage-Schlüssel, Dauer); keine rechtlichen Aussagen erfinden.
- Gestaltung wie ein Event-Plakat, nicht wie eine App: Oswald in fetten Großbuchstaben, harte Kanten (keine runden Ecken), Fotos dicht und randlos, das rot-weiße Flatterband als Markenzeichen. Keine grauen Kästen, keine Reihen aus Icon, Überschrift und Satz, keine Überschrift in normaler Schreibweise. Kein Bereich ist nur Schwarz mit Text. Grün nur im WhatsApp-Logo.
- Startseite: Intro, Startbereich (Foto, Satz, Datum, Einlass und Ort, Eintritt frei, ein Knopf), Flatterband, dann Besuch, Erlebnis, Galerie, Newsletter, WhatsApp, Mitmachen (nur ganz unten, nicht in der Navigation), Flatterband, Footer. Pro Bereich eine richtig große Sache und höchstens ein roter Button (`.primary-button`), jede Info nur einmal. „Dein Besuch“: vier große Zeilen (`.poster`), dann zuerst der Warnhinweis (`.warning`), dann `.visit-notes`. Bei 390 px Breite höchstens etwa 1000 px für „Dein Besuch“ und 5500 px für die ganze Seite. `/#faq` und `/#frage-alter` führen zu „Dein Besuch“.
- Galerie: eine wischbare Wand `#shots` mit zwei Reihen und allen Jahren hintereinander, die Jahresknöpfe springen nur (`gallery.js`). Flatterband: `tape.js`, Rot und Helligkeit stehen auch dort.
- Intro: `intro.js` (Ablauf) und `fog.js` (WebGL). Das letzte Bild muss genau auf `#heroPhoto` im Startbereich liegen. Licht geht nur weich an und aus, kein Flackern, kein Blitz. Fehlt WebGL oder ein Bild, entfällt es.
- `images/hero/gestalt.webp` und `images/intro/schaedel.webp` erzeugt `python3 tools/bilder.py` aus den Galeriefotos. Nicht von Hand bearbeiten, keine Stock- oder KI-Bilder. Fotos nie breiter als 600 px zeigen (Auflösung der Originale), am PC mit harter Kante anschneiden statt weich auslaufen lassen, nur die unscharfe Gestalt bis 900 px Höhe.
- Vorschaubild zum Teilen: `images/vorschau-2027.jpg` (1200 x 630 px, von Paul, nicht nachbearbeiten). Neues Bild immer mit neuem Dateinamen, sonst zeigt WhatsApp das alte.
- Animationen nur über Deckkraft und `transform`, kein Flackern. Fließtext, Infos und Warnhinweis werden nie ausgeblendet. Bei `prefers-reduced-motion` bewegt sich nichts, ohne JavaScript ist alles lesbar.
- `public/js/intro-preflight.js` und `public/js/unterseite.js` bleiben normale synchrone Skripte im `<head>` (ES5). Das erste entscheidet, ob das Intro läuft, das zweite setzt auf jeder Unterseite (auch Dashboard) den Merker `schattenschreck_von_unterseite`, damit es bei der Rückkehr nicht noch einmal kommt. Regeln: README, „Wann das Intro kommt“.
- Alle Bilder, Schriften, Icons, CSS und Skripte liegen im Repo. Von außen lädt nur der Google Tag Manager nach Einwilligung (`check.mjs` prüft das).
- CSS: `base, layout, sections, overlays, intro, responsive` per `<link>` in dieser Reihenfolge, kein `@import`. Alle Dateien beschreiben das Handy, Breakpoints (`min-width`) gehören in `responsive.css`. Login/Dashboard nutzen `app.css`.
- Schriften nur über die Rollen `--type-*` und Textfarben nur `--white`, `--text`, `--muted` aus `base.css` (Tabelle in der README). Ein einziges Rot: `--red` (`#b5101b`), nie als Textfarbe, auch im Logo gleich (`check.mjs` prüft das). Keine eigenen `font-size`, `font-weight` oder Farbtöne, höchstens 10 Kombinationen: nach CSS-Änderungen `node tools/schrifttest.mjs` ausführen. 404 und Danke-Seite laden `base.css` mit.
- Höhen auf der Startseite nur über `--stable-h` und die Klasse `is-quer` (`intro-preflight.js`), nie `vh`/`svh`/`dvh` oder `max-height` im `@media`: sonst springt der Startbereich am Handy mit der Adressleiste. Nach Änderungen an Startbereich oder Galerie `node tools/hoehentest.mjs` ausführen (Playwright, läuft auch als GitHub Action).
- Content-Security-Policy in `public/_headers`: keine Inline-Styles, Inline-Skripte oder `on…`-Attribute im HTML. Logos mit Ersatztext bekommen `data-fallback`.
- Team-Zuteilung steht nur in der Cloudflare-Variable `TEAM_ASSIGN`, nie im Code. PBKDF2 bleibt bei 100000 Iterationen (Limit von Cloudflare Workers).
- Eventdaten und Galerie: `public/js/modules/config.js`. **Nach jeder Änderung `node tools/check.mjs` ausführen** (läuft auch als GitHub Action).
- Das Repo ist öffentlich: keine Secrets, echten E-Mail-Adressen oder Namen vom Team einchecken.

## Logos & Favicons
- **Logos liegen immer in `public/images/brand/`** (SVG und PNG, transparent und `-dunkel`). Übersicht: `public/images/brand/README.md`.
- Überall das originale einzeilige Logo mit „HORROR“ darunter: `/images/brand/logo-quer.svg` (`width="2567" height="464"`). Auf der Startseite steht es nur in der Kopfzeile (oben größer, beim Scrollen kleiner), nie zweimal gleichzeitig.
- Favicons/App-Icons liegen im Root von `public/`: `favicon.ico`, `favicon.svg`, `favicon-16/32/48.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `site.webmanifest`.
- Head-Block für jede neue Seite:
  ```html
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  ```
- Alles davon wird erzeugt mit `python3 tools/brand/build.py` (braucht `pip install potracer pillow numpy`) aus den Originalen in `tools/brand/quellen/`. Neues Logo = Original dort ersetzen und Skript erneut ausführen.
- Markenfarben: Rot `#b5101b`, Weiß `#e6e6e6`, Hintergrund `#0c0a0b`.
