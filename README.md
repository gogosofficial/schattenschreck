# Schattenschreck

Webseite zum Horror-Event **Schattenschreck** (31.10.2027, ab 18:30 Uhr, Bad Segeberg) mit geschütztem Team-Bereich für Live-Erschrecker. Gehostet auf **Cloudflare Pages** (statische Dateien aus `public/` plus Pages Functions aus `functions/`).

Seiten: `/` (Startseite mit Tor-Intro), `/besuch`, `/galerie`, `/ueber-uns`, `/mitmachen`, `/impressum`, `/datenschutz`, `/newsletter-danke`, 404. `/umzug` ist die kurze Adresse für das Plakat in Wardersee und leitet auf `/#umzug`. `/login` und `/dashboard` sind nirgends verlinkt und normalerweise abgeschaltet (siehe „Team-Bereich einschalten“).

Plan, Design-Entscheidungen und offene Punkte vom Umbau 2027: [`docs/relaunch-plan.md`](docs/relaunch-plan.md).

## Ordner

| Ort | Inhalt |
|---|---|
| `public/*.html` | Die Seiten. Kopf, Menü, Fuß, Banner und Galerie darin kommen aus `tools/bausteine/` |
| `public/css/` | `grundlagen` (Farben, Schriften, Größen), `bausteine` (Kopf, Fuß, Knöpfe, Listen mit Linien, Eckdaten, große Ansicht), `start` + `intro` (Startseite), `seiten` (Unterseiten), `app` (Login, Dashboard) |
| `public/js/` | `fenster.js`, `intro-preflight.js`, `unterseite.js` laufen synchron im `<head>`. `main.js` startet die Startseite, `unterseiten.js` alle anderen, beide holen sich Module aus `modules/` |
| `public/images/` | `galerie/` (Fotos), `gogos.webp` (Logo im Fuß), `tor/` (Intro), `brand/` (Logos), Vorschaubild zum Teilen |
| `functions/`, `lib/` | Serverseite: Newsletter, Login, Dashboard, Schutz gegen zu viele Versuche |
| `email-templates/` | Zwei Mails zum Einfügen in Brevo |
| `tools/` | Skripte zum Bauen und Prüfen |

Die Seite lädt beim Aufruf nichts von fremden Servern.

## Etwas ändern

**Texte:** direkt in der passenden Datei in `public/`. Ausnahme: Alles zwischen `<!-- bau:… -->` und `<!-- /bau:… -->` kommt aus `tools/bausteine/` und wird mit `node tools/bausteine.mjs` in alle Seiten geschrieben.

**Datum, Uhrzeit, Ort:** zuerst `EVENT_CONFIG` in `public/js/modules/config.js`, dann `node tools/check.mjs`. Das Skript nennt jede Stelle, die noch nicht passt (Seiten, Kalenderdatei, Dashboard, Mails, diese README). Eine Endzeit gibt es nicht.

**Adresse und Anfahrt (Sommer 2027):** In `public/besuch.html` ist die Stelle mit `ANFAHRT` markiert. Der Satz darunter fällt dann weg. Dazu den Satz zur Adresse im Bereich `#umzug` der Startseite, das JSON-LD und die Kalenderdatei anpassen.

**Fotos austauschen:** Datei in `public/images/galerie/` mit gleichem Namen ersetzen (`2024-2.webp`, Hochformat 3:4, gern 1200 × 1600 oder größer). Mehr ist nicht nötig, die Ausschnitte macht das CSS. Browser behalten das alte Bild bis zu einer Woche.

**Foto ergänzen:** als `<Jahr>-<Nr>.webp` ablegen, in `config.js` bei `GALLERY` eine Beschreibung anhängen und die Nummer in `GALLERY_ORDER` einsortieren (das stärkste Bild zuerst), `node tools/bausteine.mjs` ausführen und die Zahl „18 Bilder“ in `index.html` und `galerie.html` ändern.

**Vorschaubild zum Teilen:** 1200 × 630. Ein neues Bild braucht einen neuen Dateinamen, sonst zeigt WhatsApp das alte.

## Prüfen

```bash
node tools/check.mjs          # Eventdaten, Links, Bilder, Bausteine, Sicherheitsregeln
node tools/hoehentest.mjs     # Seite springt am Handy nicht (braucht Playwright)
node tools/vorschau.mjs       # Seite lokal ansehen, verhält sich wie Cloudflare. Der Newsletter ist dort nur eine Attrappe
```

Die ersten beiden laufen bei jedem Push als GitHub Action.

## Wann das Tor kommt

| Fall | Tor |
|---|---|
| Startseite neu öffnen | ja |
| Startseite aktualisieren (auch mit Anker oder nach einer Unterseite) | ja, die Seite springt nach oben |
| Rückkehr von einer Unterseite, Zurück/Vor im Browser | nein |
| Link direkt zu einem Bereich (`/#newsletter`, `/umzug`) | nein |
| `prefers-reduced-motion` | nein |

Unterseiten setzen dafür mit `js/unterseite.js` einen Merker in `sessionStorage`, `js/intro-preflight.js` liest und löscht ihn. Das Tor ist vom ersten sichtbaren Bild an in Bewegung und nach rund 1,8 Sekunden durch. Tippen, Klicken, Scrollen oder eine Taste bricht es nicht ab, sondern stößt es in etwa 0,5 Sekunden ganz auf. Sind seine Bilder nach 2,5 Sekunden nicht geladen, geht es ohne Tor los. Dauer und Kurven stehen in `css/intro.css`, der Rest in `INTRO_CONFIG` in `config.js`.

## Feste Fensterhöhe

Am Handy klappt die Adressleiste beim Scrollen ein und aus. In manchen Browsern ändern sich dabei `vh`, `svh`, `dvh` und `max-height` im `@media`, die Seite würde springen. `js/fenster.js` misst die Werte darum einmal vor dem ersten Bild und setzt `--vh-100`, `--svh-100`, `--dvh-100`, `--stable-h` und bei flachen Fenstern die Klasse `is-h560`. Neu gemessen wird nur beim Drehen, am PC auch bei neuer Höhe. Im CSS der Webseite nur diese Werte benutzen.

## Konfiguration in Cloudflare

| Variable         | Inhalt |
|------------------|--------|
| `TEAM_LOGIN`     | Nur mit dem Wert `an` gibt es Login und Dashboard. Fehlt die Variable, zeigen beide 404. |
| `USERS`          | JSON-Objekt `{ "email": "pbkdf2$…", … }`. Eine Zeile pro Person erzeugt `tools/hash.mjs`. |
| `SESSION_SECRET` | Langer, zufälliger Geheimwert zum Signieren der Sitzungen. |
| `BREVO_API_KEY`  | API-Schlüssel aus Brevo (*SMTP & API → API-Schlüssel*). Als **verschlüsselte** Variable (Secret) anlegen. |
| `BREVO_LIST_ID`  | Nummer der Brevo-Liste, in die bestätigte Kontakte kommen (nur die Zahl, z. B. `3`). |
| `BREVO_DOI_TEMPLATE_ID` | Nummer der Double-Opt-In-Vorlage in Brevo (nur die Zahl). |
| `TEAM_ASSIGN`    | Optional: Posten, Schicht und Aufgaben pro Person als JSON (siehe „Dashboard-Inhalte pflegen“). |
| `RATE_DB`        | Optional: D1-Datenbank-**Binding** (keine Variable) gegen zu viele Versuche (siehe unten). |

Alle Variablen unter *Cloudflare Dashboard → Workers & Pages → schattenschreck → Einstellungen → Variablen und Geheimnisse* für **Production** (und bei Bedarf Preview) eintragen und danach neu deployen. Schlüssel und IDs stehen nie im Code.

### Team-Bereich einschalten

`TEAM_LOGIN` mit dem Wert `an` anlegen und neu deployen. Zum Abschalten die Variable löschen oder einen anderen Wert eintragen und neu deployen. Solange er aus ist, zeigen `/login` und `/dashboard` die normale 404-Seite, `/api/login` und `/api/logout` antworten mit 404. Steht er dauerhaft auf `an`, Punkt 3 und 9 in `public/datenschutz.html` anpassen.

Neues Teammitglied anlegen:

```bash
node tools/hash.mjs max@mail.de "Wunschpasswort"
```

Die ausgegebene Zeile in `USERS` einfügen. Wer aus `USERS` entfernt wird, ist sofort gesperrt.

## Newsletter (Brevo)

Das Formular auf der Startseite (`/#newsletter`) schickt Vorname, E-Mail und Einwilligung an `/api/newsletter`. Die Function prüft Herkunft (Origin), Eingaben und das versteckte Honeypot-Feld und ruft dann `POST https://api.brevo.com/v3/contacts/doubleOptinConfirmation` auf. Brevo verschickt die Bestätigungsmail; erst nach dem Klick landet der Kontakt in der Liste und wird auf `/newsletter-danke.html` (gleiche Domain wie die Anfrage) weitergeleitet.

Einmalig in Brevo einrichten:

1. **Kontaktattribut** `VORNAME` (Typ Text) anlegen, falls es noch nicht existiert.
2. **Liste** anlegen (z. B. „Schattenschreck Newsletter“). Ihre ID kommt in `BREVO_LIST_ID`.
3. **Bestätigungsvorlage**: neue E-Mail-Vorlage, Inhalt von `email-templates/doi-bestaetigung.html` per *Eigenen Code einfügen* übernehmen, Betreff z. B. „Bitte bestätige deine Anmeldung“, Absender verifizieren, aktivieren. Die Vorlage muss den Platzhalter `{{ doubleoptin }}` enthalten und als Double-Opt-In-Vorlage markiert sein (Tag `optin`). Ihre ID kommt in `BREVO_DOI_TEMPLATE_ID`.
4. **Willkommensmail**: `email-templates/willkommen.html` als zweite Vorlage anlegen und über eine Automation verschicken (*Automations → Kontakt wird zu Liste hinzugefügt → E-Mail senden*). Abmeldelink: `{{ unsubscribe }}`.
5. Empfehlung: in Brevo die eigene Domain authentifizieren (SPF/DKIM), damit die Mails nicht im Spam landen.

Wird eine Vorlage im Repo geändert, muss ihr Inhalt in Brevo neu eingefügt werden, das passiert nicht automatisch.

## Cookie-Einwilligung

`public/js/modules/consent.js` speichert die Entscheidung mit Zeitstempel in `localStorage` (`schattenschreck_cookie_consent_v2`) und fragt nach 12 Monaten neu (`CONSENT_MONTHS` in `config.js`). Alte v1-Einträge werden beim nächsten Besuch übernommen, die 12 Monate zählen dann ab diesem Tag. Der Google Tag Manager lädt nur nach Zustimmung. Google Analytics 4 (`G-ETWRR52YNY`) läuft als Tag **im Tag Manager**: kein eigenes gtag-Skript in den Code einbauen, sonst wird doppelt gezählt. Beim Widerruf werden `_ga` und `_ga_*` gelöscht und Google Analytics abgeschaltet. Der Banner kommt nach dem Intro beim ersten Scrollen oder Tippen, spätestens nach 8 Sekunden. Auf Seiten mit `data-banner="ruhig"` am `<body>` (Impressum, Datenschutz, Danke) kommt er nicht von selbst. Schlüssel, Dauer und gespeicherte Daten stehen in `public/datenschutz.html` (Punkt 3, 4 und 9): bei Änderungen beides anpassen, auch das Stand-Datum.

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
- `ZONES`: Bereiche im Lageplan
- `DEFAULT`: gilt für alle ohne eigenen Eintrag in `TEAM_ASSIGN`
- `RULES`, `NOTRUF`, `TEAM_MAIL`: Regeln und Notfallkontakte

### Posten zuteilen (`TEAM_ASSIGN`)

Wer wo steht, gehört nicht in dieses öffentliche Repo, sondern in die Cloudflare-Variable `TEAM_ASSIGN` (als Secret anlegen, danach neu deployen):

```json
{
  "beispiel@mail.de": {
    "zone": "huette",
    "post": "Gartenhütte",
    "slot": "ganzer Abend",
    "tasks": ["Kostüm und Maske testen", "Posten beziehen", "Funk/Handy-Check mit Team"]
  }
}
```

- Schlüssel ist die E-Mail-Adresse aus `USERS`, mehrere Personen mit Komma trennen.
- `zone` ist eine `id` aus `ZONES` in `functions/dashboard.js` (`eingang`, `weg`, `huette`, `wiese`, `hecke`, `schuppen`).
- Fehlt die Variable, eine Person oder ein Feld, gilt dafür `DEFAULT` („Wird noch zugeteilt“). Ist das JSON kaputt, gilt `DEFAULT` für alle, und in den Function-Logs steht ein Hinweis.

Das Abhaken von Aufgaben wird nur im Browser gespeichert (localStorage), nicht auf dem Server.

## Lokal testen

Mit Newsletter, Login und Dashboard:

```bash
npx wrangler pages dev public
```

Für den Login lokal eine Datei `.dev.vars` anlegen (nicht committen):

```
TEAM_LOGIN=an
SESSION_SECRET=irgendein-langer-testwert
USERS={"beispiel@mail.de":"pbkdf2$100000$…"}
BREVO_API_KEY=dein-brevo-testschluessel
BREVO_LIST_ID=3
BREVO_DOI_TEMPLATE_ID=7
```

Achtung: Mit echtem API-Schlüssel verschickt auch der lokale Test echte Bestätigungsmails.
