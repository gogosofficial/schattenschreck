# Schattenschreck

Webseite zum Horror-Event **Schattenschreck** (31.10.2027, Wardersee) mit geschütztem Team-Bereich für Live-Erschrecker. Gehostet auf **Cloudflare Pages** (statische Dateien aus `public/` plus Pages Functions aus `functions/`).

## Ordnerstruktur

```
schattenschreck/
├── public/                     Statische Dateien (Build-Ausgabeverzeichnis für Cloudflare Pages)
│   ├── index.html              Öffentliche Startseite (Intro, Hero mit Countdown, Besuch, Erlebnis, Galerie, Newsletter, FAQ, Mitmachen)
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
│   ├── images/                 Logo, GOGOS-Logo, Vorschaubild fürs Teilen (og.jpg), galerie/
│   ├── css/                    Einbindung per <link> in genau dieser Reihenfolge (responsive.css immer zuletzt):
│   │   ├── base.css            Schriften, Design-Tokens, Basis, Buttons & Links
│   │   ├── layout.css          Header & Navigation, Hero, Flatterband, Abschnitte allgemein
│   │   ├── sections.css        Besuch, Erlebnis, Galerie, Newsletter, FAQ, Mitmachen, Footer, Rechtsseiten
│   │   ├── overlays.css        Galerie-Dialog, Cookie-Banner, Nach-oben-Button
│   │   ├── intro.css           Intro, Einblenden beim Scrollen
│   │   ├── responsive.css      Breakpoints, reduzierte Bewegung, Kontrast
│   │   └── app.css             Styles für Login und Dashboard (gleiche Farben & Schriften)
│   └── js/
│       ├── intro-preflight.js  Läuft synchron im <head> vor dem ersten Paint: entscheidet, ob das Intro gezeigt wird; leitet alte Links (/#impressumModal, /#datenschutzModal) weiter; gibt die Seite frei, falls main.js nicht lädt
│       ├── main.js             Einstieg der Startseite: importiert die Module und startet sie einzeln abgesichert
│       ├── legal.js            Einstieg von /impressum und /datenschutz (Cookie-Einstellungen, Header, Nach-oben-Button)
│       ├── modules/            Native ES-Module
│       │   ├── config.js       Eventdaten, Galerie, Intro-Feinabstimmung, GTM-ID (HIER ANPASSEN)
│       │   ├── utils.js        Kleine Hilfsfunktionen ohne Zustand
│       │   ├── state.js        Gemeinsamer Zustand: reduceMotion, offenes Overlay, inert, Scroll-Sperre
│       │   ├── overlays.js     Öffnen/Schließen, Escape, Fokusfalle für Menü und Galerie
│       │   ├── share.js        „Freunden schicken“: Teilen-Menü oder Link kopieren (Text steht am Button in index.html)
│       │   └── intro.js, navigation.js, gallery.js, countdown.js, newsletter.js, faq.js, reveal.js, consent.js
│       ├── login.js            Login-Formular: Validierung, Passwort anzeigen, Fehlermeldungen
│       └── dashboard.js        Dashboard: Abmelden, Aufgaben-Fortschritt, Bereichsnavigation
├── functions/                  Cloudflare Pages Functions (serverseitig)
│   ├── dashboard.js            GET /dashboard: prüft die Sitzung und rendert das Dashboard (Posten, Aufgaben, Karte, Regeln)
│   └── api/
│       ├── login.js            POST /api/login: prüft E-Mail + Passwort, setzt Sitzungs-Cookie
│       ├── logout.js           POST /api/logout: löscht das Sitzungs-Cookie
│       └── newsletter.js       POST /api/newsletter: prüft die Eingaben, startet Brevo-Double-Opt-In
├── lib/
│   └── auth.js                 Gemeinsame Auth-Logik: PBKDF2-Passwortprüfung, signierte Sitzungen (HMAC)
├── email-templates/            E-Mail-Vorlagen zum Einfügen in Brevo (werden nicht ausgeliefert)
│   ├── doi-bestaetigung.html   Double-Opt-In-Bestätigungsmail (Link: {{ doubleoptin }})
│   └── willkommen.html         Willkommensmail nach der Bestätigung (Anrede: {{ contact.VORNAME }})
├── tools/
│   ├── hash.mjs                Lokales Hilfsskript: erzeugt Passwort-Hashes für die USERS-Variable
│   ├── check.mjs               Prüft Eventdaten, interne Links, Bilder, Module und Galerie-Anzahl
│   └── brand/                  Erzeugt Logos und Favicons (siehe CLAUDE.md)
└── .github/workflows/check.yml Führt tools/check.mjs bei jedem Push aus
```

Schriften, Logos und Galerie-Bilder liegen lokal in `public/fonts/` und `public/images/`. Die Seite lädt beim Aufruf nichts von Dritten nach (so steht es auch in der Datenschutzerklärung, Punkt 5). Die E-Mail-Vorlagen laden ihr Logo mit voller Adresse von der eigenen Domain (`/images/brand/logo-mail.png`).

### Galerie-Bilder ergänzen

1. Bild als `<Jahr>-<Nr>.webp` (Anzeige) und `<Jahr>-<Nr>.jpg` (Link „Bild in voller Größe öffnen“) nach `public/images/galerie/` legen, Hochformat 3:4.
2. In `public/js/modules/config.js` in `GALLERY_SOURCE` beim Jahr unter `images` eine kurze Bildbeschreibung anhängen bzw. ein neues Jahr eintragen. Die Zahl der Beschreibungen ist die Zahl der Bilder; sie werden als alt-Text vorgelesen.
3. Optional: Vorschaubild im Abschnitt „Galerie“ in `public/index.html` tauschen (`data-gallery-year`, `data-gallery-index` ab 0) und die Zahl im Button „Alle 18 Bilder ansehen“ anpassen.
4. `node tools/check.mjs` ausführen.

### Eventdaten ändern

Maßgeblich ist `EVENT_CONFIG` in `public/js/modules/config.js`. Dieselben Daten stehen noch in `public/index.html` (Texte, Meta-Tags, JSON-LD), `public/404.html`, `public/schattenschreck-<Jahr>.ics`, `functions/dashboard.js`, `email-templates/willkommen.html` und oben in dieser README. Erst `config.js` ändern, dann `node tools/check.mjs` ausführen: Das Skript listet jede Stelle auf, die noch nicht passt. Es läuft auch bei jedem Push als GitHub Action.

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

Alle Variablen unter *Cloudflare Dashboard → Workers & Pages → schattenschreck → Einstellungen → Variablen und Geheimnisse* für **Production** (und bei Bedarf Preview) eintragen und danach neu deployen. Schlüssel und IDs stehen nie im Code.

Neues Teammitglied anlegen:

```bash
node tools/hash.mjs max@mail.de "Wunschpasswort"
```

Die ausgegebene Zeile in `USERS` einfügen. Wer aus `USERS` entfernt wird, ist sofort gesperrt.

## Newsletter (Brevo)

Das Formular auf der Startseite (zwischen Galerie und FAQ, in der Navigation als „Newsletter“ verlinkt) schickt Vorname, E-Mail und Einwilligung an `/api/newsletter`. Die Function prüft Herkunft (Origin), Eingaben und das versteckte Honeypot-Feld und ruft dann `POST https://api.brevo.com/v3/contacts/doubleOptinConfirmation` auf. Brevo verschickt die Bestätigungsmail; erst nach dem Klick landet der Kontakt in der Liste und wird auf `/newsletter-danke.html` (gleiche Domain wie die Anfrage) weitergeleitet.

Einmalig in Brevo einrichten:

1. **Kontaktattribut** `VORNAME` (Typ Text) anlegen, falls es noch nicht existiert.
2. **Liste** anlegen (z. B. „Schattenschreck Newsletter“). Ihre ID kommt in `BREVO_LIST_ID`.
3. **Bestätigungsvorlage**: neue E-Mail-Vorlage, Inhalt von `email-templates/doi-bestaetigung.html` per *Eigenen Code einfügen* übernehmen, Betreff z. B. „Bitte bestätige deine Anmeldung“, Absender verifizieren, aktivieren. Die Vorlage muss den Platzhalter `{{ doubleoptin }}` enthalten und als Double-Opt-In-Vorlage markiert sein (Tag `optin`). Ihre ID kommt in `BREVO_DOI_TEMPLATE_ID`.
4. **Willkommensmail**: `email-templates/willkommen.html` als zweite Vorlage anlegen und über eine Automation verschicken (*Automations → Kontakt wird zu Liste hinzugefügt → E-Mail senden*). Abmeldelink: `{{ unsubscribe }}`.
5. Empfehlung: in Brevo die eigene Domain authentifizieren (SPF/DKIM), damit die Mails nicht im Spam landen.

Wird eine Vorlage im Repo geändert, muss ihr Inhalt in Brevo neu eingefügt werden, das passiert nicht automatisch.

Hinweis: Wird der Abschnitt in der Datenschutzerklärung (Punkt 8) geändert, etwa weil das Öffnungs-/Klick-Tracking in Brevo abgeschaltet wird, den Text entsprechend anpassen.

## Cookie-Einwilligung

`public/js/modules/consent.js` speichert die Entscheidung mit Zeitstempel in `localStorage` (`schattenschreck_cookie_consent_v2`) und fragt nach 12 Monaten neu (`CONSENT_MONTHS` in `config.js`). Alte v1-Einträge werden beim nächsten Besuch übernommen, die 12 Monate zählen dann ab diesem Tag. Der Google Tag Manager lädt nur nach Zustimmung. Auf `/impressum` und `/datenschutz` erscheint der Banner nicht von selbst. Schlüssel, Dauer und gespeicherte Daten stehen in `public/datenschutz.html` (Punkt 3 und 9): bei Änderungen beides anpassen, auch das Stand-Datum.

## Dashboard-Inhalte pflegen

Alle Inhalte stehen oben in `functions/dashboard.js` im Block **HIER ANPASSEN**:

- `EVENT`, `EVENT_START`, `EVENT_END`: Eventtext und Zeiten für die Statusanzeige „Noch X Tage“
- `ZONES`: Bereiche der Gartenkarte
- `ASSIGN`: Posten, Schicht und Aufgaben pro E-Mail-Adresse (kleingeschrieben)
- `RULES`, `NOTRUF`, `TEAM_MAIL`: Regeln und Notfallkontakte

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
