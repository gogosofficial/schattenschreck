# Schattenschreck

Webseite zum Horror-Event **Schattenschreck** (31.10.2027, Wardersee) mit geschütztem Team-Bereich für Live-Erschrecker. Gehostet auf **Cloudflare Pages** (statische Dateien aus `public/` plus Pages Functions aus `functions/`).

## Ordnerstruktur

```
schattenschreck/
├── public/                     Statische Dateien (Build-Ausgabeverzeichnis für Cloudflare Pages)
│   ├── index.html              Öffentliche Startseite (Intro, Startbereich, Besuch, Erlebnis, Galerie, Newsletter und WhatsApp, Mitmachen)
│   ├── impressum.html          /impressum
│   ├── datenschutz.html        /datenschutz (mit Cookie-Einstellungen)
│   ├── login.html              Team-Login
│   ├── newsletter-danke.html   Zielseite nach dem Klick auf den Bestätigungslink („Anmeldung bestätigt“)
│   ├── 404.html                Fehlerseite für unbekannte Adressen
│   ├── _redirects              Leitet alte Asset-Pfade (/ss.css, /login.js, /dash.js) auf die neuen um
│   ├── _headers                Cache- und Sicherheits-Header für Cloudflare Pages
│   ├── robots.txt, sitemap.xml Hinweise für Suchmaschinen
│   ├── schattenschreck-2027.ics Kalendereintrag zum Herunterladen (Datum/Uhrzeit bei Änderungen anpassen)
│   ├── favicon.svg, favicon.png, apple-touch-icon.png
│   ├── fonts/                  Oswald und DM Sans als lokale Variable Fonts (woff2)
│   ├── images/                 Logos (brand/, gogos.webp im Footer), Vorschaubild fürs Teilen (vorschau-2027.jpg; neues Bild immer mit neuem Dateinamen, sonst zeigt WhatsApp das alte), galerie/, dazu hero/ und intro/ (gestalt.webp und schaedel.webp erzeugt tools/bilder.py)
│   ├── css/                    Einbindung per <link> in genau dieser Reihenfolge (responsive.css immer zuletzt):
│   │   ├── base.css            Schriften, Design-Tokens, Basis, Buttons & Links
│   │   ├── layout.css          Kopfzeile & Navigation, Startbereich, Abschnitte allgemein
│   │   ├── sections.css        Besuch, Erlebnis, Galerie, Newsletter, Mitmachen, Footer, Rechtsseiten
│   │   ├── overlays.css        Galerie-Dialog, Cookie-Banner
│   │   ├── intro.css           Intro, Auftritt der Fotos beim Scrollen
│   │   ├── responsive.css      Was Tablet und PC anders machen, Querformat, reduzierte Bewegung, Kontrast
│   │   ├── app.css             Styles für Login und Dashboard (gleiche Farben & Schriften)
│   │   └── 404.css, danke.css  Styles der Fehler- und der Newsletter-Danke-Seite
│   └── js/
│       ├── intro-preflight.js  Läuft synchron im <head> vor dem ersten Paint: entscheidet, ob das Intro läuft (siehe „Wann das Intro kommt“); leitet alte Links (/#impressumModal, /#datenschutzModal) weiter; gibt die Seite frei, falls main.js nicht lädt
│       ├── unterseite.js       Merker im <head> aller Unterseiten: von dort zurück zur Startseite kommt kein Intro
│       ├── main.js             Einstieg der Startseite: importiert die Module und startet sie einzeln abgesichert
│       ├── legal.js            Einstieg von /impressum und /datenschutz (Cookie-Einstellungen, Kopfzeile)
│       ├── danke.js            Einstieg von /newsletter-danke
│       ├── modules/            Native ES-Module
│       │   ├── config.js       Eventdaten, Galerie, Intro-Feinabstimmung, GTM-ID (HIER ANPASSEN)
│       │   ├── utils.js        Kleine Hilfsfunktionen ohne Zustand
│       │   ├── state.js        Gemeinsamer Zustand: reduceMotion, offenes Overlay, inert, Scroll-Sperre
│       │   ├── overlays.js     Öffnen/Schließen, Escape, Fokusfalle für Menü und Galerie
│       │   ├── images.js       Ersatztext, wenn ein Logo nicht lädt (<img data-fallback>)
│       │   ├── share.js        „Freunden schicken“: Teilen-Menü oder Link kopieren (Text steht am Button in index.html)
│       │   ├── tape.js         Flatterband: weht leicht und beim schnellen Scrollen stärker
│       │   ├── reveal.js       Kopfzeile, Fotos kommen aus der Dunkelheit
│       │   ├── intro.js        Ablauf des Intros: wo das Licht steht, Überspringen, langsame Geräte
│       │   ├── fog.js          Zeichnet Licht, Nebel und Fotos des Intros (WebGL)
│       │   └── navigation.js, gallery.js, countdown.js, newsletter.js, consent.js
│       ├── login.js            Login-Formular: Validierung, Passwort anzeigen, Fehlermeldungen
│       └── dashboard.js        Dashboard: Abmelden, Aufgaben-Fortschritt, Bereichsnavigation
├── functions/                  Cloudflare Pages Functions (serverseitig)
│   ├── dashboard.js            GET /dashboard: prüft die Sitzung und rendert das Dashboard (Posten, Aufgaben, Karte, Regeln)
│   └── api/
│       ├── login.js            POST /api/login: prüft E-Mail + Passwort, setzt Sitzungs-Cookie
│       ├── logout.js           POST /api/logout: löscht das Sitzungs-Cookie
│       └── newsletter.js       POST /api/newsletter: prüft die Eingaben, startet Brevo-Double-Opt-In
├── lib/
│   ├── auth.js                 Gemeinsame Auth-Logik: PBKDF2-Passwortprüfung (100000 Iterationen, Limit von Cloudflare Workers), signierte Sitzungen (HMAC)
│   └── ratelimit.js            Begrenzung gegen zu viele Versuche (optionales D1-Binding RATE_DB)
├── email-templates/            E-Mail-Vorlagen zum Einfügen in Brevo (werden nicht ausgeliefert)
│   ├── doi-bestaetigung.html   Double-Opt-In-Bestätigungsmail (Link: {{ doubleoptin }})
│   └── willkommen.html         Willkommensmail nach der Bestätigung (Anrede: {{ contact.VORNAME }})
├── tools/
│   ├── hash.mjs                Lokales Hilfsskript: erzeugt Passwort-Hashes für die USERS-Variable
│   ├── check.mjs               Prüft Eventdaten, interne Links, Bilder, Module, Galerie-Bilder und dass nichts von außen geladen wird
│   ├── hoehentest.mjs          Höhentest im Browser: Beim Ein- und Ausklappen der Adressleiste darf nichts springen
│   ├── schrifttest.mjs         Schrifttest im Browser: zählt Schriftkombinationen auf allen Besucherseiten (höchstens 10)
│   ├── bilder.py               Baut die Bilder für Intro und Startbereich aus zwei Galeriefotos
│   ├── ratelimit.sql           Tabelle für RATE_DB
│   └── brand/                  Erzeugt Logos und Favicons (siehe CLAUDE.md)
└── .github/workflows/check.yml Führt check.mjs, hoehentest.mjs und schrifttest.mjs bei jedem Push aus
```

Schriften, Logos und Galerie-Bilder liegen lokal in `public/fonts/` und `public/images/`. Die Seite lädt beim Aufruf nichts von Dritten nach (so steht es auch in der Datenschutzerklärung, Punkt 5). Die E-Mail-Vorlagen laden ihr Logo mit voller Adresse von der eigenen Domain (`/images/brand/logo-mail.png`) und nutzen nur System-Schriften.

### Galerie-Bilder ergänzen

1. Bild als `<Jahr>-<Nr>.webp` (Anzeige) und `<Jahr>-<Nr>.jpg` (Link „Bild in voller Größe öffnen“) nach `public/images/galerie/` legen, Hochformat 3:4.
2. In `public/js/modules/config.js` in `GALLERY_SOURCE` beim Jahr unter `images` eine kurze Bildbeschreibung anhängen bzw. ein neues Jahr eintragen. Die Zahl der Beschreibungen ist die Zahl der Bilder; sie werden als alt-Text vorgelesen.
3. Dasselbe Bild in `public/index.html` im Abschnitt „Galerie“ in `#shots` hinter den anderen Bildern des Jahres als `.shot` ergänzen, mit derselben Beschreibung (`data-gallery-year`, `data-gallery-index` ab 0). Neues Jahr: Das erste Bild bekommt `id="bilder-<Jahr>"` und das Schild `.shot-year`, dazu kommt ein Knopf mit `data-year` in `#yearTabs`.
4. `node tools/check.mjs` ausführen. Das Skript meldet Bilder, die auf der Seite fehlen oder anders beschrieben sind.

### Schriftsystem

Alle Besucherseiten (Startseite, Impressum, Datenschutz, 404, Danke-Seite) benutzen nur die Rollen aus `base.css`:

| Variable | Wofür | Aussehen |
| --- | --- | --- |
| `--type-poster` | Das Größte im Bereich: Satz im Startbereich, die vier Zeilen bei „Dein Besuch“, Handymenü | Oswald 700, Großbuchstaben, 57 px bei 390 px Breite, 104 px bei 1440 px |
| `--type-section` | Bereichsüberschrift | Oswald 700, Großbuchstaben, 46 px bei 390 px Breite, 84 px bei 1440 px |
| `--type-heading` | Zwischenüberschrift, Datum, Jahre | Oswald 600, Großbuchstaben, 22 px Handy, 28 px ab 900 px |
| `--type-text`, `--type-strong` | Text, Betonung und Feldnamen | DM Sans 400 und 600, 17 px |
| `--type-small` | Zusätze und Hinweise | DM Sans 400, 15 px |
| `--type-button` | Knöpfe und Menü am PC | Oswald 600, Großbuchstaben, 17 px |

Textfarben: `--white` (hell), `--text` (normal) und `--muted` (gedämpft). Es gibt genau ein Rot, `--red` (`#b5101b`), auch im Logo (`tools/brand/build.py`). Es steht in Flächen, Linien und Symbolen, nie als Textfarbe: Dafür wäre es auf Schwarz zu dunkel. `node tools/schrifttest.mjs` zählt alle Kombinationen und meldet mehr als 10. Das Skript braucht Playwright: `npm install --no-save playwright && npx playwright install chromium`.

### Dein Besuch und Navigation

- „Dein Besuch“ ist wie ein Event-Plakat gebaut: vier große Zeilen (`.poster`: Datum, Einlass, Ort, Eintritt), dann der Warnhinweis mit Absperrband, dann das Kleingedruckte (`.visit-notes`). Dort ist die Überschrift schon die Antwort („Fotos ohne Blitz“), ein Satz kommt nur dazu, wenn er etwas Neues sagt. Eine neue Info ist ein weiteres `<li>`. Der Bereich soll am Handy etwa 1000 px hoch bleiben.
- Alte Links auf `/#faq` und `/#frage-alter` landen in „Dein Besuch“.
- Navigation: Besuch, Erlebnis, Galerie, Newsletter. „Mitmachen“ steht bewusst nur ganz unten auf der Seite.
- Es gibt nur ein Logo auf der Seite, das in der Kopfzeile. Oben im Startbereich ist es größer, beim Scrollen wird es kleiner und die Kopfzeile voll deckend.
- Datenschutz: Jede Überschrift hat eine Sprungmarke (`#punkt-1` und so weiter). Neue Punkte auch ins Inhaltsverzeichnis oben eintragen.

### Eventdaten ändern

Maßgeblich ist `EVENT_CONFIG` in `public/js/modules/config.js`. Dieselben Daten stehen noch in `public/index.html` (Texte, Meta-Tags, JSON-LD), `public/404.html`, `public/schattenschreck-<Jahr>.ics`, `functions/dashboard.js`, `email-templates/willkommen.html` und oben in dieser README. Erst `config.js` ändern, dann `node tools/check.mjs` ausführen: Das Skript listet jede Stelle auf, die noch nicht passt. Es läuft auch bei jedem Push als GitHub Action.

### Intro

Eine Taschenlampe sucht im Nebel, findet den Schädel und geht aus. Dann geht rotes Licht an und die Gestalt steht da. Das letzte Bild liegt genau auf dem Foto im Startbereich, darum gibt es keinen sichtbaren Schnitt. Dauer etwa 5 Sekunden. Die erste Geste (Tippen, Scrollen, Taste) springt zum roten Licht, die zweite schließt, „Überspringen“ schließt sofort.

`intro.js` rechnet aus, wo das Licht steht, `fog.js` zeichnet mit WebGL. Zeiten stehen in `INTRO_CONFIG` in `config.js`. Schafft das Gerät keine 45 Bilder pro Sekunde, wird gröber gezeichnet. Ohne WebGL, bei Ladefehlern oder sehr langsamem Netz (3 Sekunden) entfällt das Intro.

### Wann das Intro kommt

| Fall | Intro |
|---|---|
| Startseite neu öffnen | ja |
| Startseite aktualisieren (auch mit `#galerie` in der Adresse oder nach einer Unterseite) | ja, die Seite springt nach oben, der Anker verschwindet |
| Rückkehr von Impressum, Datenschutz, Login, Dashboard, 404 oder Newsletter-Danke (Link, Logo, Zurück) | nein, bei „Zurück“ an der alten Stelle |
| Zurück/Vor im Browser | nein |
| Link direkt zu einem Bereich (`/#newsletter`) | nein |
| `prefers-reduced-motion` | nein |

Unterseiten setzen dafür mit `js/unterseite.js` den Merker `schattenschreck_von_unterseite` in `sessionStorage`, `js/intro-preflight.js` liest und löscht ihn. Jede neue Unterseite braucht das Skript im `<head>` (`check.mjs` meldet, wenn es fehlt).

### Feste Fensterhöhe

Am Handy klappt die Adressleiste beim Scrollen ein und aus. In Chrome auf dem iPhone ändern sich dabei `vh`, `svh` und `dvh`, der Startbereich würde springen. `js/intro-preflight.js` misst die Höhe darum einmal vor dem ersten Bild und setzt auf `<html>` die Variable `--stable-h` und im Querformat die Klasse `is-quer`. Neu gemessen wird nur bei neuer Breite (Drehen), am PC mit Maus auch bei neuer Höhe. Ohne JavaScript gilt `100svh`.

Im CSS der Startseite also nie `vh`, `svh`, `dvh` oder `max-height` im `@media` verwenden (`check.mjs` meldet es). Den Test im Browser startet man so:

```bash
npm install --no-save playwright && npx playwright install chromium
node tools/hoehentest.mjs
```

### JavaScript-Module

- Neues Modul: Datei in `public/js/modules/` anlegen, in `main.js` importieren und in `index.html` eine `modulepreload`-Zeile ergänzen (`check.mjs` meldet, wenn sie fehlt).
- Importe nur in eine Richtung, nie im Kreis: `config`/`utils` → `state` → `overlays` → alles andere.
- CSS und JS werden mit `must-revalidate` ausgeliefert (`_headers`), damit nach einem Deploy nie alte und neue Module gemischt laufen.

## Konfiguration in Cloudflare

| Variable         | Inhalt |
|------------------|--------|
| `USERS`          | JSON-Objekt `{ "email": "pbkdf2$…", … }`. Eine Zeile pro Person erzeugt `tools/hash.mjs`. |
| `SESSION_SECRET` | Langer, zufälliger Geheimwert zum Signieren der Sitzungen. |
| `BREVO_API_KEY`  | API-Schlüssel aus Brevo (*SMTP & API → API-Schlüssel*). Als **verschlüsselte** Variable (Secret) anlegen. |
| `BREVO_LIST_ID`  | Nummer der Brevo-Liste, in die bestätigte Kontakte kommen (nur die Zahl, z. B. `3`). |
| `BREVO_DOI_TEMPLATE_ID` | Nummer der Double-Opt-In-Vorlage in Brevo (nur die Zahl). |
| `TEAM_ASSIGN`    | Optional: Posten, Schicht und Aufgaben pro Person als JSON (siehe „Dashboard-Inhalte pflegen“). |
| `RATE_DB`        | Optional: D1-Datenbank-**Binding** (keine Variable) gegen zu viele Versuche (siehe unten). |

Alle Variablen unter *Cloudflare Dashboard → Workers & Pages → schattenschreck → Einstellungen → Variablen und Geheimnisse* für **Production** (und bei Bedarf Preview) eintragen und danach neu deployen. Schlüssel und IDs stehen nie im Code.

Neues Teammitglied anlegen:

```bash
node tools/hash.mjs max@mail.de "Wunschpasswort"
```

Die ausgegebene Zeile in `USERS` einfügen. Wer aus `USERS` entfernt wird, ist sofort gesperrt.

## Newsletter (Brevo)

Das Formular auf der Startseite (zwischen Galerie und „Mitmachen“, in der Navigation als „Newsletter“ verlinkt) schickt Vorname, E-Mail und Einwilligung an `/api/newsletter`. Die Function prüft Herkunft (Origin), Eingaben und das versteckte Honeypot-Feld und ruft dann `POST https://api.brevo.com/v3/contacts/doubleOptinConfirmation` auf. Brevo verschickt die Bestätigungsmail; erst nach dem Klick landet der Kontakt in der Liste und wird auf `/newsletter-danke.html` (gleiche Domain wie die Anfrage) weitergeleitet.

Einmalig in Brevo einrichten:

1. **Kontaktattribut** `VORNAME` (Typ Text) anlegen, falls es noch nicht existiert.
2. **Liste** anlegen (z. B. „Schattenschreck Newsletter“). Ihre ID kommt in `BREVO_LIST_ID`.
3. **Bestätigungsvorlage**: neue E-Mail-Vorlage, Inhalt von `email-templates/doi-bestaetigung.html` per *Eigenen Code einfügen* übernehmen, Betreff z. B. „Bitte bestätige deine Anmeldung“, Absender verifizieren, aktivieren. Die Vorlage muss den Platzhalter `{{ doubleoptin }}` enthalten und als Double-Opt-In-Vorlage markiert sein (Tag `optin`). Ihre ID kommt in `BREVO_DOI_TEMPLATE_ID`.
4. **Willkommensmail**: `email-templates/willkommen.html` als zweite Vorlage anlegen und über eine Automation verschicken (*Automations → Kontakt wird zu Liste hinzugefügt → E-Mail senden*). Abmeldelink: `{{ unsubscribe }}`.
5. Empfehlung: in Brevo die eigene Domain authentifizieren (SPF/DKIM), damit die Mails nicht im Spam landen.

Wird eine Vorlage im Repo geändert, muss ihr Inhalt in Brevo neu eingefügt werden, das passiert nicht automatisch.

Hinweis: Wird der Abschnitt in der Datenschutzerklärung (Punkt 8) geändert, etwa weil das Öffnungs-/Klick-Tracking in Brevo abgeschaltet wird, den Text entsprechend anpassen.

## Cookie-Einwilligung

`public/js/modules/consent.js` speichert die Entscheidung mit Zeitstempel in `localStorage` (`schattenschreck_cookie_consent_v2`) und fragt nach 12 Monaten neu (`CONSENT_MONTHS` in `config.js`). Alte v1-Einträge werden beim nächsten Besuch übernommen, die 12 Monate zählen dann ab diesem Tag. Der Google Tag Manager lädt nur nach Zustimmung. Google Analytics 4 (`G-ETWRR52YNY`) läuft als Tag **im Tag Manager**: kein eigenes gtag-Skript in den Code einbauen, sonst wird doppelt gezählt. Beim Widerruf werden `_ga` und `_ga_*` gelöscht und Google Analytics abgeschaltet. Auf `/impressum` und `/datenschutz` erscheint der Banner nicht von selbst. Schlüssel, Dauer und gespeicherte Daten stehen in `public/datenschutz.html` (Punkt 3, 4 und 9): bei Änderungen beides anpassen, auch das Stand-Datum.

## Schutz gegen zu viele Versuche (optional, D1)

`lib/ratelimit.js` begrenzt Login und Newsletter, sobald das D1-Binding `RATE_DB` existiert. Ohne Binding oder bei einem Datenbankfehler läuft alles ohne Begrenzung weiter.

| Bereich | pro IP | pro E-Mail-Adresse |
|---|---|---|
| Login (nur Fehlversuche) | 15 in 15 Minuten | 60 in 15 Minuten |
| Newsletter | 10 pro Stunde | 3 in 24 Stunden |

Danach antwortet die API mit `429`, bis das Zeitfenster abgelaufen ist. IP und E-Mail werden nur als HMAC (Schlüssel: `SESSION_SECRET`) gespeichert, abgelaufene Einträge bei der nächsten Anfrage gelöscht. Werden Zeiten geändert, auch Punkt 10 in `public/datenschutz.html` anpassen.

Einrichten im Cloudflare Dashboard:

1. D1-Datenbank anlegen, z. B. `schattenschreck-limits`.
2. In der Konsole der Datenbank den Inhalt von `tools/ratelimit.sql` ausführen:

   ```sql
   CREATE TABLE IF NOT EXISTS rate_limits (
     id TEXT PRIMARY KEY,
     n INTEGER NOT NULL,
     expires INTEGER NOT NULL
   );
   CREATE INDEX IF NOT EXISTS rate_limits_expires ON rate_limits (expires);
   ```
3. *Workers & Pages → schattenschreck → Settings → Bindings → Add → D1 database*: Name `RATE_DB`, Datenbank auswählen.
4. Neu deployen.

Lokal: `npx wrangler pages dev public --d1 RATE_DB` (die Tabelle muss in der lokalen Datenbank ebenfalls angelegt werden).

## Content-Security-Policy

`public/_headers` erlaubt auf den statischen Seiten nur eigene Dateien und die Google-Adressen für Tag Manager und Google Analytics 4. Werbefunktionen (Google-Signale, `doubleclick.net`) sind bewusst nicht freigegeben. Deshalb gibt es im HTML keine `<style>`-Blöcke, `style`-Attribute, Inline-Skripte oder `onerror`/`onclick` (`check.mjs` meldet sie). Tags in GTM, die andere Dienste laden oder eigenes HTML/JavaScript enthalten, werden blockiert, bis die Adressen in `_headers` stehen. Das Dashboard setzt seine eigene, strengere Policy in `functions/dashboard.js`.

## Dashboard-Inhalte pflegen

Alle Inhalte stehen oben in `functions/dashboard.js` im Block **HIER ANPASSEN**:

- `EVENT`, `EVENT_START`, `EVENT_END`: Eventtext und Zeiten für die Statusanzeige „Noch X Tage“
- `ZONES`: Bereiche der Gartenkarte
- `DEFAULT`: gilt für alle ohne eigenen Eintrag in `TEAM_ASSIGN`
- `RULES`, `NOTRUF`, `TEAM_MAIL`: Regeln und Notfallkontakte

### Posten zuteilen (`TEAM_ASSIGN`)

Wer wo steht, gehört nicht in dieses öffentliche Repo, sondern in die Cloudflare-Variable `TEAM_ASSIGN` (als Secret anlegen, danach neu deployen):

```json
{
  "beispiel@mail.de": {
    "zone": "huette",
    "post": "Gartenhütte",
    "slot": "18:00–22:00 Uhr",
    "tasks": ["Kostüm und Maske testen", "Posten 17:00 Uhr beziehen", "Funk/Handy-Check mit Team"]
  }
}
```

- Schlüssel ist die E-Mail-Adresse aus `USERS`, mehrere Personen mit Komma trennen.
- `zone` ist eine `id` aus `ZONES` in `functions/dashboard.js` (`eingang`, `weg`, `huette`, `wiese`, `hecke`, `schuppen`).
- Fehlt die Variable, eine Person oder ein Feld, gilt dafür `DEFAULT` („Wird noch zugeteilt“). Ist das JSON kaputt, gilt `DEFAULT` für alle, und in den Function-Logs steht ein Hinweis.

Das Abhaken von Aufgaben wird nur im Browser gespeichert (localStorage), nicht auf dem Server.

## Lokal testen

```bash
node tools/check.mjs
npx wrangler pages dev public
```

Für den Login lokal eine Datei `.dev.vars` anlegen (nicht committen):

```
SESSION_SECRET=irgendein-langer-testwert
USERS={"beispiel@mail.de":"pbkdf2$100000$…"}
BREVO_API_KEY=dein-brevo-testschluessel
BREVO_LIST_ID=3
BREVO_DOI_TEMPLATE_ID=7
```

Achtung: Mit echtem API-Schlüssel verschickt auch der lokale Test echte Bestätigungsmails.
