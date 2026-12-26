# Schattenschreck – Hinweise für Claude Code

Statische Website (Cloudflare Pages) in `public/`, Pages Functions in `functions/`.

## Aufbau
- Kein Framework, kein Build-Schritt, keine externen Skripte oder Schriften.
- JavaScript der Startseite: native ES-Module in `public/js/modules/`, gestartet von `public/js/main.js`. Gemeinsamer Zustand (reduceMotion, offenes Overlay, inert, Scroll-Sperre) nur in `state.js`, Overlay-Logik nur in `overlays.js`. Keine zirkulären Importe. Jedes Modul braucht eine `modulepreload`-Zeile im HTML.
- Impressum und Datenschutz sind eigene Seiten (`impressum.html`, `datenschutz.html`, Einstieg `public/js/legal.js`). Footer und Cookie-Banner stehen in allen drei Seiten: Änderungen überall nachziehen. Der Datenschutztext muss zum Code passen (Cookies, localStorage-Schlüssel, Dauer); keine rechtlichen Aussagen erfinden.
- Die Startseite ist bewusst das Design von Commit `fb48b17` (Tag `vor-neuem-design`) mit dem Tor-Intro davor (`intro.js`, Bilder in `images/tor/`). Aussehen, Texte und Tor nur ändern, wenn es ausdrücklich verlangt wird.
- `public/js/intro-preflight.js` und `public/js/unterseite.js` bleiben normale synchrone Skripte im `<head>` (ES5). Das erste entscheidet, ob das Tor kommt, das zweite setzt auf jeder Unterseite (auch Dashboard) den Merker `schattenschreck_von_unterseite`, damit es bei der Rückkehr nicht noch einmal kommt. Regeln: README, „Wann das Tor kommt“.
- Höhen auf der Startseite nur über `--vh-100`, `--svh-100`, `--dvh-100`, `--stable-h` und die Klasse `is-h560` (`intro-preflight.js`), nie `vh`/`svh`/`dvh` oder `max-height` im `@media`: sonst springt der Hero am Handy mit der Adressleiste. Nach Änderungen an Hero, Tor oder Galerie `node tools/hoehentest.mjs` ausführen (Playwright, läuft auch als GitHub Action).
- CSS: `base, layout, sections, overlays, intro, responsive` per `<link>` in dieser Reihenfolge, kein `@import`. Breakpoints gehören in `responsive.css`. Login/Dashboard nutzen `app.css`.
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
