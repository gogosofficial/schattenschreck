# Schattenschreck – Hinweise für Claude Code

Statische Website (Cloudflare Pages) in `public/`, Pages Functions in `functions/`. Ausführlich: `README.md`. Design-Entscheidungen: `docs/relaunch-plan.md`.

## Regeln
- **Ort:** „Bad Segeberg“ steht fest. Genauere Angaben oder Anhaltspunkte zum Standort gehören weder in Text noch Code noch Commits. Die Adresse gibt Paul selbst bekannt. Wardersee nur als früherer Ort.
- **Öffentliches Repo:** keine Secrets, keine echten E-Mail-Adressen oder Namen vom Team. Einzige Ausnahme: Der volle Name des Verantwortlichen steht auf dessen Wunsch in `impressum.html` und `datenschutz.html`, nirgends sonst. Die Anschrift der GOGOS Gruppe (ohne Namen) steht zusätzlich in den Mail-Fußzeilen. Team-Zuteilung nur in der Cloudflare-Variable `TEAM_ASSIGN`.
- **Nichts erfinden:** keine Zahlen, Zitate, Endzeit, Bedingungen oder rechtlichen Aussagen. Der Datenschutztext muss zum Code passen (Cookies, Speicher-Schlüssel, Dauer).
- **Design** nur auf ausdrücklichen Wunsch ändern. Ernst, dunkel, ruhig, wie ein gutes Filmplakat, nicht wie Halloween-Deko:
  - Überschriften, Knöpfe und Menü in Oswald und Großbuchstaben, alles andere in DM Sans. Nur die sieben Größen aus `grundlagen.css`.
  - Fast schwarzer Grund, Knochenton, **ein** Rot (`--rot`, Hover `--rot-hell`) nur für Hauptknopf, feine Linien und die Tage im Countdown. Kein Blau, Gelb oder Creme außerhalb der Fotos.
  - Ordnung durch 1 Pixel feine Linien und ein Raster mit zwölf Spalten. Nichts Schiefes, Rundes, keine Requisiten (Schild, Zettel, Zaun, Kringelband), keine Schrift mit Schatten.
  - Flatterband genau zweimal: unter dem Einstieg der Startseite und über der Warnung auf `/besuch`.
  - Fotos sind nur 600 × 800 groß: nie breiter als 560 Pixel zeigen. In der großen Ansicht bis 600. Groß nur 2023-1, 2023-2, 2023-3 (abgedunkelt), 2024-2, 2024-5, 2026-1. 2024-4, 2025-3, 2026-3 und 2026-5 nur in der Galerie. Auf keiner Seite ein Foto doppelt.
  - GOGOS-Logo (`images/gogos.webp`) bleibt im Fuß, unverändert in Türkis.
  - Countdown ohne Kasten, vier gleich große Werte. Tor sofort in Bewegung (höchstens 2,2 Sekunden, ein Tipp beschleunigt).
  - Texte per Du, kurz, sachlich. Keine Scherze, keine Werbefloskeln.
- Beim Testen keine echten Newsletter-Mails auslösen (`tools/vorschau.mjs` hat eine Attrappe).

## Technik
- Kein Framework, keine externen Skripte oder Schriften. Kein Build bei Cloudflare.
- Kopf, Menü, Fuß, Banner, Galerie, Inhaltsverzeichnis (Datenschutz) und `modulepreload` stehen in `tools/bausteine/` bzw. `config.js`. Danach `node tools/bausteine.mjs`. Nie zwischen den `bau:`-Markern von Hand ändern.
- CSS je Seite: `grundlagen`, `bausteine`, dann `start` + `intro` oder `seiten`. Login/Dashboard nutzen nur `app.css`.
- JavaScript: native ES-Module ohne zirkuläre Importe. Gemeinsamer Zustand nur in `state.js`, Overlay-Logik nur in `overlays.js`. `fenster.js`, `intro-preflight.js`, `unterseite.js` bleiben synchrone ES5-Skripte im `<head>`. Jede Unterseite braucht `fenster.js` und `unterseite.js` (Login und Dashboard nur `unterseite.js`).
- Höhen nur über `--vh-100`, `--svh-100`, `--dvh-100`, `--stable-h` und `is-h560`, nie direkt `vh`/`svh`/`dvh` oder `max-height` im `@media`.
- Bewegung nur mit `transform` und `opacity`, höchstens drei Lichtwechsel pro Sekunde. Ohne JavaScript und bei `prefers-reduced-motion` ist alles sichtbar.
- Strenge Content-Security-Policy in `public/_headers`: keine Inline-Styles, Inline-Skripte, `on…`-Attribute oder `data:`-Bilder.
- Login und Dashboard laufen nur mit `TEAM_LOGIN=an` (`lib/teamlogin.js`), sonst 404. Nirgends verlinken.
- PBKDF2 bleibt bei 100000 Iterationen (Limit von Cloudflare Workers).
- **Nach jeder Änderung `node tools/check.mjs`**, nach Änderungen an Layout oder Intro auch `node tools/hoehentest.mjs`.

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
