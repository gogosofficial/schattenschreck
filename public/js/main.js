/* =====================================================
   EINSTIEG DER STARTSEITE
   Jedes Modul ist einzeln abgesichert: Fällt eins aus, laufen die anderen weiter.
   Lädt diese Datei gar nicht, gibt js/fenster.js die Seite frei.
===================================================== */

import { initCountdown } from "./modules/countdown.js";
import { initIntro, releaseIntro } from "./modules/intro.js";
import { initNewsletter } from "./modules/newsletter.js";
import { initSchreck } from "./modules/schreck.js";
import { starten } from "./modules/seite.js";

try {
    initIntro();
} catch (err) {
    console.error("Intro-Initialisierungsfehler:", err);
    releaseIntro();
}

starten([initCountdown, initNewsletter, initSchreck]);
