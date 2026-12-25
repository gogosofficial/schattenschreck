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
   Pro Jahr: label (Tab-Text), note (Hinweis, optional), images (Bildbeschreibungen).
   images: eine Beschreibung pro Bild in Reihenfolge der Nummern; so viele Einträge, so viele Bilder.
   Die Beschreibung wird Menschen vorgelesen, die das Bild nicht sehen können: kurz sagen, was drauf ist.
   Neue Jahre einfach als weiteren Eintrag ergänzen – Tabs entstehen automatisch. */
export const GALLERY_PATH = "/images/galerie/";

export const GALLERY_SOURCE = {
    "2026": {
        label: "2026",
        note: "Neu: die Bilder von 2026",
        images: [
            "Skelett lehnt nachts am Gartenzaun, der Schädel halb rot, die Rippen von innen beleuchtet",
            "Leuchtende Laterne auf einem Stoffbündel neben einem Holzkreuz, alles in rotem Licht",
            "Weißer Geist mit Totenschädel hängt vor einem Tarnnetz und hält sich einen Arm vor die Brust",
            "Zombiefigur mit leuchtendem Oberkörper und zerfetztem Gewand hinter Absperrband",
            "Puppe mit Maske und Kapuze hängt im roten Licht vor einem Tarnnetz"
        ]
    },
    "2025": {
        label: "2025",
        note: "",
        images: [
            "Dunkler Garten mit Tarnnetz, Absperrband und kleinen Lichtern am Boden",
            "Rose im roten Licht, dahinter Absperrband und eine Puppe im dunklen Garten",
            "Vornübergebeugte Puppe mit Axt im Rücken und Kunstblut neben einem Holzkreuz auf dem Rasen",
            "Abgesperrter Weg durch den rot und orange beleuchteten Garten in der Dämmerung",
            "Rasen mit Absperrband, Holzkreuz und gebeugter Puppe im Schein kleiner Lichter"
        ]
    },
    "2024": {
        label: "2024",
        note: "",
        images: [
            "Haus und Pavillon im roten Nebel unter dunkelblauem Abendhimmel",
            "Gestalt im schwarzen Kapuzenmantel steht unter gelben Laternen im roten Licht",
            "Maskierte Gestalt mit Kapuze und Klinge in der Hand, in tiefes Rot getaucht",
            "Geisterfigur mit Totenschädel und zerrissenem weißem Tuch hängt am Pavillon",
            "Verschwommene Gestalt mit Kapuze hält sich eine Klinge vors Gesicht, alles in Rot"
        ]
    },
    "2023": {
        label: "2023",
        note: "",
        images: [
            "Skelett steht hinter einem Eisenzaun, dahinter zieht roter Nebel am Haus vorbei",
            "Zwei dunkle Gestalten im roten Nebel vor dem Haus, davor ein helles Licht am Boden",
            "Dichter weißer Nebel zieht bei Tageslicht über Gartenzaun und Holzkreuze"
        ]
    }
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
