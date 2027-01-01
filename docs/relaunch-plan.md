# Relaunch 2027: Plan und aktueller Stand

Diese Datei ist das Gedächtnis des Umbaus. Nach einer Unterbrechung hier lesen und beim ersten offenen Punkt weitermachen.

## Aktueller Stand

Der Relaunch ist seit dem 1. Januar 2027 auf `main` und live. Danach folgte der „Feinschliff“ (eigener Abschnitt unten, Branch `feinschliff`).

Sicherung des alten Stands: Branch `sicherung-vor-relaunch-2027` (der Tag `vor-relaunch-2027` ließ sich aus dieser Umgebung nicht pushen).

## Design-Entscheidungen

**Idee:** Die Seite läuft wie der Abend. Oben blaue Dämmerung, nach unten Nacht. Das Flatterband führt durch.

| Thema | Entscheidung | Warum das nur zu Schattenschreck passt |
|---|---|---|
| Farben | Nacht `#0d0a0a`, Dämmerung `#24324b`, ein Rot `#b8141f` (Hover `#c61a25`), Laterne `#eeb043`, Knochen `#ece3d2` | Aus 2024-2 und 2023-1 abgelesen: blauer Abendhimmel, roter Nebel, gelbe Laternen. Das Logo behält sein eigenes dunkleres Rot |
| Schrift | Überschriften **Protest Strike** (OFL), Text DM Sans | Sieht aus wie mit breitem Pinsel auf ein Brett gemalt, so wie Schilder im Garten. Passt zum gekritzelten Logo, ohne es nachzumachen |
| Flatterband | Eigens gerechnete SVGs mit Falten und Drehungen (`tools/flatterband.mjs`), am Einstieg straff gespannt | Auf allen Fotos von 2025 hängt genau dieses Band |
| Blickfang Einstieg | Foto 2024-2: Gestalt im Umhang unter den Laternen. Überschrift „Da steht jemand im Nebel.“ beschreibt genau das Foto | Echter Erschrecker aus dem eigenen Team, kein Symbolbild |
| Blickfang Umzug | Ein Ortsausgangsschild bei Nacht: oben Bad Segeberg, unten Wardersee, durchgestrichen vom Flatterband, das danach zum neuen Ort hochläuft. Datum und Eintritt auf einem Zusatzschild am selben Pfosten | Jeder kennt das Schild. Es erzählt den Umzug ohne einen Satz. Das ist die eine größere Stelle mit Laternengelb |
| Countdown | Große Ziffern in der Plakatschrift direkt auf dem Abendhimmel, die Tage am größten, kein Kasten | Wirkt wie ein Teil vom Plakat, nicht wie ein Zähler aus dem Baukasten |
| Fußbereich | Vier Gruppen, darüber der Gartenzaun als scharfer Umriss vor dem letzten Abendrot | Hier ist der Garten zu Ende |
| Mehr als nur Erschrecken | Ein Weg mit vier Stationen, Fotos versetzt und verschieden groß, das Band läuft von einer zur nächsten | So läuft man durch den Garten |
| Dranbleiben | Ein Zettel in Knochenton, am Band befestigt | Hellste Stelle im dunkelsten Teil der Seite, das Formular ist nicht zu übersehen |
| Augen am Zaun | Hinter dem Zaun am Ende der Startseite blinzeln zwei Augen | Reine Deko, für niemanden im Weg |
| Bewegung | Intro mit dem Tor (rund 2 Sekunden, sofort in Bewegung, ein Tipp macht es schneller). Beim Scrollen: Himmel wird dunkel, Nebel und Band ziehen | Nur `transform` und `opacity`, bei reduzierter Bewegung steht alles still |

Technik dazu:
- Kopf, Menü, Fuß, Banner stehen einmal in `tools/bausteine/` und werden mit `node tools/bausteine.mjs` in alle Seiten geschrieben.
- Alles ohne JavaScript sichtbar. Skripte verschieben nur, sie blenden keine Inhalte ein.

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

## Prüfrunden

**Runde 1 (Startseite):** 5 neue Prüfer. Behoben: Ortsschild lief bei 1024 über, Überschrift lag bei 768 auf Text, harte Kante am Foto bei 1920, lose Bandstücke (jetzt läuft das Band von Foto zu Foto), viel leeres Schwarz im „Weg“, Cookie-Banner verdeckte Datum und Ort (kommt jetzt beim ersten Scrollen, spätestens nach 8 Sekunden, und ist kleiner), lange Mail-Adresse sprengte die Erfolgsmeldung, „Zurück“ landete falsch, Tor blieb stehen, wenn ein Skript hängt, mehrere Texte genauer. Nicht übernommen: andere Überschrift statt „Mehr als nur Erschrecken“ (mag Paul), WhatsApp und Instagram nur einmal (steht so im Auftrag).

**Runde 2 (Unterseiten):** 5 neue Prüfer, kein schwerer Fund. Behoben: „Zurück“ am Handy schließt jetzt das große Bild, Seiten ragen bei stark vergrößerter Schrift nicht mehr heraus, harte Kante im Himmel kurzer Seiten, Datum brach ungünstig um, zweites Foto auf /mitmachen, Loch im Raster 2025, Menü und Banner im Querformat, Plakat-Text sagt jetzt auch, was Schattenschreck ist, Lageplan im Dashboard passt aufs Handy, Mail-Fußzeile größer. Nicht übernommen: „Coming soon“ streichen (Text von Paul). Lighthouse mobil: Leistung 96 bis 100, alles andere 100.

**Runde 3 (vor der Veröffentlichung):** 5 neue Prüfer. Behoben: Cookie-Banner lag über dem offenen Menü und ließ Tipps durch, Datum auf /besuch bei großer Schrift abgeschnitten, harte Kanten in Nebel und Himmel auf breiten Schirmen, Gestalt auf dem roten Foto jetzt erkennbar, Umbrüche.

## Feinschliff (Januar 2027)

- [x] Tor-Intro, Countdown, Umzug, Augen, Fußbereich, „Dein Besuch“
- [x] Datenschutz (Widerspruchsrecht, Bewerbungen), Mitmachen, Team-Login abschaltbar, Bildwiederholungen
- [x] Prüfrunde 1 (Besucher, Design, Handy, Technik): kein schwerer Fund. Behoben: Zaun schärfer, Augen sitzen hinter den Stäben, Foto im Einstieg auf breiten Schirmen weicher, „Dein Besuch“ kompakter, Countdown-Texte im Querformat, doppelte Schriftgröße, Tor am PC nach einem Klick erst ganz offen, Torpfosten ohne Kante, Sprung nach oben bei langsamem Netz
- [x] Prüfrunde 2 mit neuen Prüfern: kein schwerer Fund, Design freigegeben. Behoben: Torpfosten verschwanden beim Aufschwingen, Eingaben vor dem Laden des Skripts, Umbrüche bei doppelter Schriftgröße, Fotos im Querformat, Rangfolge auf Besuch, Mitmachen und Über uns
- [ ] Nach `main`, live geprüft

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
