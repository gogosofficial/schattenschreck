/* =====================================================
   EINSTIEG DER STARTSEITE
   Importiert die Module und startet sie. Jedes Modul ist einzeln abgesichert:
   Fällt eins aus, laufen die anderen weiter.
   Lädt diese Datei gar nicht, gibt js/intro-preflight.js die Seite frei.
===================================================== */

import { initCookieConsent } from "./modules/consent.js";
import { initCountdown } from "./modules/countdown.js";
import { initExperience } from "./modules/experience.js";
import { initFaq } from "./modules/faq.js";
import { initGallery } from "./modules/gallery.js";
import { initImageFallbacks } from "./modules/images.js";
import { initIntro, releaseIntro } from "./modules/intro.js";
import { initActiveNav, initMobileMenu } from "./modules/navigation.js";
import { initNewsletter } from "./modules/newsletter.js";
import { initOverlays } from "./modules/overlays.js";
import { initScrollAndReveal } from "./modules/reveal.js";
import { initShare } from "./modules/share.js";
import { initTape } from "./modules/tape.js";

window.__schattenschreckInitialized = true;

try {
    initIntro();
} catch (err) {
    console.error("Intro-Initialisierungsfehler:", err);
    releaseIntro();
}

[
    initImageFallbacks,
    initCookieConsent,
    initOverlays,
    initMobileMenu,
    initExperience,
    initGallery,
    initCountdown,
    initTape,
    initShare,
    initNewsletter,
    initFaq,
    initScrollAndReveal,
    initActiveNav
].forEach((initFn) => {
    try {
        initFn();
    } catch (err) {
        console.error("Modul-Initialisierungsfehler:", err);
    }
});
