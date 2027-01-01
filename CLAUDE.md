# Schattenschreck – Hinweise für Claude Code

Statische Website (Cloudflare Pages) in `public/`, Pages Functions in `functions/`. Ausführlich: `README.md`. Design-Entscheidungen: `docs/relaunch-plan.md`.

## Regeln
- **Ort:** „Bad Segeberg“ steht fest. Genauere Angaben oder Anhaltspunkte zum Standort gehören weder in Text noch Code noch Commits. Die Adresse gibt Paul selbst bekannt. Wardersee nur als früherer Ort.
- **Öffentliches Repo:** keine Secrets, keine echten E-Mail-Adressen oder Namen vom Team. Einzige Ausnahme: Der volle Name des Verantwortlichen steht auf dessen Wunsch in `impressum.html` und `datenschutz.html`, nirgends sonst. Die Anschrift der GOGOS Gruppe (ohne Namen) steht zusätzlich in den Mail-Fußzeilen. Team-Zuteilung nur in der Cloudflare-Variable `TEAM_ASSIGN`.
- **Nichts erfinden:** keine Zahlen, Zitate, Endzeit, Bedingungen oder rechtlichen Aussagen. Der Datenschutztext muss zum Code passen (Cookies, Speicher-Schlüssel, Dauer).
- **Design** nur auf ausdrücklichen Wunsch ändern. Countdown ohne Kasten, Tor sofort in Bewegung (höchstens 2,2 Sekunden, ein Tipp beschleunigt). Ein Rot (`--rot`, Hover `--rot-hell`), Laternengelb nur als kleines Licht, Farben und Größen nur über die Variablen in `grundlagen.css`. Texte per Du, kurz, konkret.
- Beim Testen keine echten Newsletter-Mails auslösen (`tools/vorschau.mjs` hat eine Attrappe).

## Technik
- Kein Framework, keine externen Skripte oder Schriften. Kein Build bei Cloudflare.
- Kopf, Menü, Fuß, Banner, Galerie und `modulepreload` stehen in `tools/bausteine/` bzw. `config.js`. Danach `node tools/bausteine.mjs`. Nie zwischen den `bau:`-Markern von Hand ändern.
- CSS je Seite: `grundlagen`, `bausteine`, dann `start` + `intro` oder `seiten`. Login/Dashboard nutzen nur `app.css`.
- JavaScript: native ES-Module ohne zirkuläre Importe. Gemeinsamer Zustand nur in `state.js`, Overlay-Logik nur in `overlays.js`. `fenster.js`, `intro-preflight.js`, `unterseite.js` bleiben synchrone ES5-Skripte im `<head>`. Jede Unterseite braucht `fenster.js` und `unterseite.js`.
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
