/* =====================================================
   EINSTIEG FÜR /impressum UND /datenschutz
   Cookie-Einstellungen, Header-Zustand und Nach-oben-Button
===================================================== */

import { initCookieConsent } from "./modules/consent.js";
import { initImageFallbacks } from "./modules/images.js";
import { initScrollAndReveal } from "./modules/reveal.js";

[
    initImageFallbacks,
    // Der Banner soll den Rechtstext nicht verdecken: Er öffnet sich hier nur über die Buttons
    () => initCookieConsent({ askOnLoad: false }),
    initScrollAndReveal
].forEach((initFn) => {
    try {
        initFn();
    } catch (err) {
        console.error("Modul-Initialisierungsfehler:", err);
    }
});
