/* =====================================================
   WAS AUF JEDER SEITE LÄUFT
===================================================== */

import { initCookieConsent } from "./consent.js";
import { initGallery } from "./gallery.js";
import { initImageFallbacks } from "./images.js";
import { initMobileMenu } from "./navigation.js";
import { initOverlays } from "./overlays.js";
import { initSzene } from "./szene.js";

export function starten(weitere) {
    window.__schattenschreckInitialized = true;
    document.documentElement.classList.add("js-enabled");
    [
        initImageFallbacks,
        // Auf Rechtsseiten (data-banner="ruhig") verdeckt der Banner den Text nicht von selbst
        () => initCookieConsent({ askOnLoad: document.body.dataset.banner !== "ruhig" }),
        initOverlays,
        initMobileMenu,
        initGallery,
        initSzene,
        ...weitere
    ].forEach((init) => {
        try {
            init();
        } catch (err) {
            console.error("Modul-Initialisierungsfehler:", err);
        }
    });
}
