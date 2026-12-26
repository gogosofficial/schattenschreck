# Schattenschreck – Hinweise für Claude Code

Statische Website (Cloudflare Pages) in `public/`, Pages Functions in `functions/`.

## Aufbau
- Kein Framework, kein Build-Schritt, keine externen Skripte oder Schriften.
- JavaScript der Startseite: native ES-Module in `public/js/modules/`, gestartet von `public/js/main.js`. Gemeinsamer Zustand (reduceMotion, offenes Overlay, inert, Scroll-Sperre) nur in `state.js`, Overlay-Logik nur in `overlays.js`. Keine zirkulären Importe. Jedes Modul braucht eine `modulepreload`-Zeile im HTML.
- Impressum und Datenschutz sind eigene Seiten (`impressum.html`, `datenschutz.html`, Einstieg `public/js/legal.js`). Footer und Cookie-Banner stehen in allen drei Seiten: Änderungen überall nachziehen. Der Datenschutztext muss zum Code passen (Cookies, localStorage-Schlüssel, Dauer); keine rechtlichen Aussagen erfinden.
- Startseite: Tor-Intro (`intro.js`, Bilder in `images/tor/` aus Pauls Vorlage, nicht nachzeichnen), Hero, dann Besuch, Erlebnis, Galerie, Newsletter/WhatsApp, Mitmachen. Abstände in „Dein Besuch“ und „Nichts verpassen“ kommen aus Pauls Vorlage, sonst 8/16/24/40/64/104 px, pro Bereich höchstens ein roter Button (`.primary-button`), jede Info nur einmal. „Dein Besuch“ ist eine Liste aus gleich gebauten Zeilen (`.visit-row`: Überschrift, ganze Sätze), der Warnhinweis steht immer zuerst. Eine FAQ gibt es nicht mehr, `/#faq` und `/#frage-alter` führen zu „Dein Besuch“.
- Bilder in `images/hero` und `images/mitmachen` erzeugt `python3 tools/bilder.py` aus den Galeriefotos. Nicht von Hand bearbeiten, keine Stock- oder KI-Bilder.
- Vorschaubild zum Teilen: `images/vorschau-2027.jpg` (1200 x 630 px, von Paul, nicht nachbearbeiten). Neues Bild immer mit neuem Dateinamen, sonst zeigt WhatsApp das alte.
- Animationen nur über Deckkraft und `transform` (Flatterband: Canvas in `tape.js`), kein Flackern. Fließtext, Infos und Warnhinweis werden nie ausgeblendet. Bei `prefers-reduced-motion` bewegt sich nichts, ohne JavaScript ist alles lesbar.
- `public/js/intro-preflight.js` und `public/js/unterseite.js` bleiben normale synchrone Skripte im `<head>` (ES5). Das erste entscheidet, ob das Tor kommt, das zweite setzt auf jeder Unterseite (auch Dashboard) den Merker `schattenschreck_von_unterseite`, damit es bei der Rückkehr nicht noch einmal kommt. Regeln: README, „Wann das Tor kommt“.
- Alle Bilder, Schriften, Icons, CSS und Skripte liegen im Repo. Von außen lädt nur der Google Tag Manager nach Einwilligung (`check.mjs` prüft das).
- CSS: `base, layout, sections, overlays, intro, responsive` per `<link>` in dieser Reihenfolge, kein `@import`. Breakpoints gehören in `responsive.css`. Login/Dashboard nutzen `app.css`.
- Schriften nur über die Rollen `--type-*` und Textfarben nur `--white`, `--text`, `--muted`, `--error` aus `base.css` (Tabelle in der README). Keine eigenen `font-size`, `font-weight` oder Farbtöne, höchstens 10 Kombinationen: nach CSS-Änderungen `node tools/schrifttest.mjs` ausführen. 404 und Danke-Seite laden `base.css` mit.
- Höhen auf der Startseite nur über `--stable-h` und die Klassen `is-h800` bis `is-quer` (`intro-preflight.js`), nie `vh`/`svh`/`dvh` oder `max-height` im `@media`: sonst springt der Hero am Handy mit der Adressleiste. Nach Änderungen an Hero, Tor oder Galerie `node tools/hoehentest.mjs` ausführen (Playwright, läuft auch als GitHub Action).
- Content-Security-Policy in `public/_headers`: keine Inline-Styles, Inline-Skripte oder `on…`-Attribute im HTML. Logos mit Ersatztext bekommen `data-fallback`.
- Team-Zuteilung steht nur in der Cloudflare-Variable `TEAM_ASSIGN`, nie im Code. PBKDF2 bleibt bei 100000 Iterationen (Limit von Cloudflare Workers).
- Eventdaten und Galerie: `public/js/modules/config.js`. **Nach jeder Änderung `node tools/check.mjs` ausführen** (läuft auch als GitHub Action).
- Das Repo ist öffentlich: keine Secrets, echten E-Mail-Adressen oder Namen vom Team einchecken.

## Logos & Favicons
- **Logos liegen immer in `public/images/brand/`** (SVG und PNG, transparent und `-dunkel`). Übersicht: `public/images/brand/README.md`.
- Standard-Logo auf Seiten: `/images/brand/logo-quer.svg` (`width="2567" height="464"`).
- Favicons/App-Icons liegen im Root von `public/`: `favicon.ico`, `favicon.svg`, `favicon-16/32/48.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `site.webmanifest`.
- Head-Block für jede neue Seite:
  ```html
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  ```
- Alles davon wird erzeugt mit `python3 tools/brand/build.py` (braucht `pip install potracer pillow numpy`) aus den Originalen in `tools/brand/quellen/`. Neues Logo = Original dort ersetzen und Skript erneut ausführen.
- Markenfarben: Rot `#96121c`, Weiß `#e6e6e6`, Hintergrund `#0c0a0b`.
