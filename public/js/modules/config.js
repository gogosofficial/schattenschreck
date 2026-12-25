/* =====================================================
   ZENTRALE KONFIGURATION
   Hier stehen alle Werte, die sich von Jahr zu Jahr ändern.
   Nach Änderungen: node tools/check.mjs
===================================================== */

/* ---- Event ----
   Datum und Zeiten stehen zusätzlich in index.html, 404.html, der .ics-Datei,
   functions/dashboard.js und email-templates/. tools/check.mjs meldet Abweichungen. */
export const EVENT_CONFIG = {
    startIso: "2027-10-31T18:00:00+01:00",
    lastEntryIso: "2027-10-31T20:00:00+01:00"
};

/* ---- Galerie-Bilder (hier jederzeit leicht austauschen / ergänzen) ----
   Die Bilder liegen in public/images/galerie/ als <Jahr>-<Nr>.webp (Anzeige)
   und <Jahr>-<Nr>.jpg (Link „Bild in voller Größe öffnen“).
   Pro Jahr: label (Tab-Text), note (Hinweis, optional), count (Anzahl Bilder).
   Neue Jahre einfach als weiteren Eintrag ergänzen – Tabs entstehen automatisch. */
export const GALLERY_PATH = "/images/galerie/";

export const GALLERY_SOURCE = {
    "2026": { label: "2026", note: "Neu: die Bilder von 2026", count: 5 },
    "2025": { label: "2025", note: "", count: 5 },
    "2024": { label: "2024", note: "", count: 5 },
    "2023": { label: "2023", note: "", count: 3 }
};

/* ---- Intro-Feinabstimmung ---- */
export const INTRO_CONFIG = {
    sessionKey: "schattenschreck_intro_seen_2027", // Muss zu SESSION_KEY in js/intro-preflight.js passen
    forceAlwaysShowInDev: false, // Bei Bedarf synchron mit FORCE_DEV_INTRO in js/intro-preflight.js auf true setzen

    // Benötigte virtuelle Scrollstrecke (Mausrad / Trackpad) in normalisierten Pixeln
    wheelDistancePx: 540,
    maxSingleWheelStepPx: 115,

    // Benötigte vertikale Wischstrecke auf Touchscreens (ca. 38% der Viewporthöhe, geklemmt auf 210–340px)
    touchViewportRatio: 0.38,
    minTouchDistancePx: 210,
    maxTouchDistancePx: 340,

    // Rückgleiten vs. automatisches Vollenden nach regulärem Finger-Loslassen (touchend)
    touchCommitThreshold: 0.62,

    // Animationsphasen (0.0 bis 1.0)
    phaseLeadInEnd: 0.14,
    phaseCurtainEnd: 0.78,

    // Glättung der Bewegung
    smoothingFactor: 0.16
};

// Muss zum Breakpoint in css/responsive.css passen (Tablet: max-width 1000px)
export const MOBILE_NAV_MAX_WIDTH = 1000;

/* ---- Cookie-Einwilligung ---- */
// Gespeichert wird { choice: "granted" | "denied", time: Zeitstempel in ms }.
// Schlüssel und Dauer stehen auch in datenschutz.html (Punkt 3).
export const CONSENT_KEY = "schattenschreck_cookie_consent_v2";
export const CONSENT_KEY_V1 = "schattenschreck_cookie_consent_v1"; // Alt: nur "granted" / "denied" ohne Zeitstempel
export const CONSENT_MONTHS = 12;
export const GTM_ID = "GTM-5DK82LGV";
