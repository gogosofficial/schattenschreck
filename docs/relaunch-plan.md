# Relaunch 2027: Plan und aktueller Stand

Diese Datei ist das Gedächtnis des Umbaus. Nach einer Unterbrechung hier lesen und beim ersten offenen Punkt weitermachen.

## Aktueller Stand

Der Relaunch ist seit dem 1. Januar 2027 live, danach kam der „Feinschliff“. Seit dem neuen Look (Branch `look`, Januar 2027) gilt die Gestaltung unten. Sie ersetzt alle früheren Entscheidungen zu Schrift, Farben und Schmuck.

Sicherungen: Branches `sicherung-vor-relaunch-2027` (alte Seite) und `sicherung-vor-look` (Stand vor dem neuen Look).

## Design-Entscheidungen

**Idee:** Ernst, dunkel, ruhig, wie das Plakat zu einem guten Horrorfilm. Die echten Fotos tragen die Stimmung, alles andere hält sich zurück.

| Thema | Entscheidung | Warum |
|---|---|---|
| Schrift | Überschriften, Knöpfe, Menü **Oswald** in Großbuchstaben, alles andere DM Sans. Sieben feste Größen | Schmal, sachlich, wie auf einem Filmplakat. Die Wirkung kommt aus der Größe |
| Farben | Grund `#060505`, zwei kaum hellere Flächen, Knochen `#f3ede2`, ein Rot `#c20d18` (Hover `#d3121e`) | Blau, Gelb und Nebel kommen nur aus den echten Fotos. Das Logo behält sein eigenes dunkleres Rot |
| Ordnung | 1 Pixel feine Linien, ein Raster mit zwölf Spalten, links der Titel, rechts der Inhalt | Gibt Halt, ohne zu schmücken |
| Einstieg | Links Schrift, rechts drei hohe Fotostreifen, der mittlere breiter und heller, die im Schwarz verschwinden. Am Handy ein Foto hinter der Schrift | Zeigt sofort, was einen erwartet |
| Flatterband | Straff, 14 Pixel, genau einmal unter dem Einstieg und als schmale Kante an der Warnung | Das echte Absperrband aus dem Garten, sparsam eingesetzt |
| Umzug | Nur Typografie: „Wardersee“ klein und durchgestrichen, „Bad Segeberg“ über die ganze Breite | Erzählt den Umzug auf einen Blick, auch für Leute vom Plakat |
| Fotos | Höchstens 560 Pixel breit, dezent abgedunkelt, gleiche Verhältnisse je Gruppe | Die Dateien sind nur 600 × 800 groß |
| Countdown | Vier gleich große Werte, Tage in Rot, kein Kasten | Ruhig und gut lesbar |
| Bewegung | Tor-Intro, langsam ziehender Nebel im Einstieg, Fotos blenden beim Scrollen ruhig ein | Nur `transform` und `opacity`, bei reduzierter Bewegung steht alles still |

Technik dazu:
- Kopf, Menü, Fuß, Banner stehen einmal in `tools/bausteine/` und werden mit `node tools/bausteine.mjs` in alle Seiten geschrieben.
- Alles ohne JavaScript sichtbar. Das Einblenden der Fotos macht allein das CSS.

## Checkliste

- [x] Sicherung, Plan
- [x] Grundlagen: Farben, Schrift, Raster, Kopf, Fuß, Menü
- [x] Startseite, Intro
- [x] Prüfrunde 1
- [x] /besuch, /galerie, /ueber-uns, /mitmachen, /umzug
- [x] Impressum, Datenschutz, Danke, 404, Login, Dashboard, Mails
- [x] Prüfrunde 2
- [x] Repo aufräumen, README, CLAUDE.md
- [x] Prüfrunde 3
- [x] Nach `main`, Live-Seite geprüft

## Neuer Look (Januar 2027)

- [x] Alte und neue Seite verglichen, Sicherung
- [x] Alle Seiten, Tor-Farben, Banner, Vorschaubild, Mails
- [x] Aufgeräumt: alte Schrift, Requisiten und ihre Skripte, Bilder und Werkzeuge entfernt
- [x] Prüfrunde 1: Seite sprang am iPhone beim Schließen des Menüs nach oben (behoben), Umbrüche, Abstände, doppelte Texte
- [x] Prüfrunde 2: Uhrzeit und Eintritt stehen jetzt oben beim Datum, Warnung schon im Einstieg verlinkt, Kapuzengestalt führt, Fuß und Formular auf einer Kante, Texte ruhiger
- [x] Prüfrunde 3: feste Zeilen in der Überschrift (Safari), Fotos auf kleinen Tablets, Ausschnitt auf /mitmachen, Tastatur im Menü
- [x] Blindvergleich in jeder Runde gewonnen (zuletzt Professionalität 8, Ernst 9, alte Seite 6 und 7, Stand davor 5 und 4)
- [x] Nach `main`, live geprüft

## Feinschliff 2 (Januar 2027)

- GOGOS-Logo steht wieder im Fuß, unverändert.
- Einstieg am Handy: Kopf, Schultern und Hand der Kapuzengestalt sind frei, erst danach beginnt der Text. Am Tablet steht nur die Gestalt neben der Überschrift.
- Fotos neu verteilt: Dein Besuch 2023-3, Mitmachen 2023-2, Über uns 2023 mit 2023-1. Auf keiner Seite ein Foto doppelt.
- Galerie am PC: bei 5, 9, 13 Bildern ein großes Bild und lauter kleine, bei 4 und 8 Viererreihen, sonst Dreierreihen. Das wählt `tools/bausteine.mjs` nach der Anzahl.
- Fuß am Handy kompakter, Datum beim Umzug nur noch eine Zeile.

## Offen für Paul

- Das Bewerbungsformular bei Tally nennt noch den 31. Oktober 2026 ab 17:00 Uhr und den Garten. Bitte dort auf 2027, ab 18:30 Uhr, Bad Segeberg ändern.
- Zwei Newsletter-Mails sind versprochen und müssen in Brevo verschickt werden: eine mit der Adresse, eine kurz vor dem 31. Oktober.
- Datenschutz, Bewerbungen (Punkt 11): Es fehlen noch die Rechtsgrundlage (auch für die Gesundheitsangaben), wie lange die Bewerbungen gespeichert werden, wer sie bei euch sieht, die genauen Firmenangaben von Tally und ob es mit Tally einen Vertrag zur Auftragsverarbeitung gibt. Das steht nirgends im Projekt und wurde deshalb nicht erfunden. Bitte klären und den Text danach prüfen lassen.
- Datenschutz, Team-Bereich (Punkt 9) und Schutz vor Login-Versuchen (Punkt 10): Hier fehlt ebenfalls die Rechtsgrundlage. Der Bereich ist abgeschaltet, vor dem Einschalten klären.
- Datenschutz, Newsletter (Punkt 8): Dort steht als Anbieter die Sendinblue GmbH. Brevo nennt sich in seinem Impressum inzwischen Brevo GmbH. Bitte im Brevo-Konto oder im Vertrag nachsehen, welcher Name gilt.
- Tally-Formular: Werden auch Minderjährige genommen? Dann braucht es vermutlich eine Regel für die Eltern.
- Mitmachen: Gibt es ein Mindestalter für Live-Erschrecker, Proben, und wie geht es nach dem Formular weiter? Besuch: Ab welchem Alter empfohlen, brauchen Kinder eine Begleitung, wie lange geht der Abend, wird man angefasst?
- Die Zonen im Team-Dashboard (`ZONES` in `functions/dashboard.js`) zeigen noch den alten Platz.
- Adresse, Anfahrt, Parken, Barrierefreiheit, Dauer der Runde und Regelung bei schlechtem Wetter (kommen im Sommer 2027).
- Die beiden Mail-Vorlagen müssen nach dem Umbau in Brevo neu eingefügt werden.
- Größere Originale der Fotos, falls vorhanden (jetzt 600 × 800).
