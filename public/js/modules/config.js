/* =====================================================
   ZENTRALE KONFIGURATION
   Hier stehen alle Werte, die sich von Jahr zu Jahr ändern.
   Nach Änderungen: node tools/bausteine.mjs und node tools/check.mjs
===================================================== */

/* ---- Event ----
   Steht auch in Texten, Meta-Angaben, Kalenderdatei, Dashboard und Mails. tools/check.mjs meldet jede Stelle, die nicht passt.
   Eine Endzeit gibt es nicht. Der Countdown zeigt ab dem Beginn „Heute Nacht“ und ab dem nächsten Tag einen Dank. */
export const EVENT_CONFIG = {
    startIso: "2027-10-31T18:30:00+01:00",
    place: "Bad Segeberg",
    formerPlace: "Wardersee"
};

/* ---- Galerie ----
   Pro Jahr eine Bildbeschreibung je Bild, in der Reihenfolge der Nummern: 2026-1.webp, 2026-2.webp …
   Die Dateien liegen in public/images/galerie/ (Hochformat 3:4, gern größer als 600 × 800).
   Die Beschreibung wird Menschen vorgelesen, die das Bild nicht sehen können. */
export const GALLERY_PATH = "/images/galerie/";

export const GALLERY = {
    "2026": [
        "Skelett lehnt nachts am Gartenzaun, der Schädel halb rot, die Rippen von innen beleuchtet",
        "Leuchtende Laterne auf einer Schubkarre mit Stoff, daneben ein Holzkreuz, alles in rotem Licht",
        "Weißer Geist mit Totenschädel hängt vor einem Tarnnetz und hält sich einen Arm vor die Brust",
        "Zombiefigur mit leuchtendem Oberkörper und zerfetztem Gewand, daneben Absperrband",
        "Puppe mit Maske und Kapuze hängt im roten Licht vor einem Tarnnetz"
    ],
    "2025": [
        "Dunkler Garten mit Tarnnetz, Absperrband und kleinen Lichtern am Boden",
        "Rose im roten Licht, dahinter Absperrband und eine Puppe im dunklen Garten",
        "Vornübergebeugte Puppe mit Axt im Rücken und Kunstblut neben einem Holzkreuz auf dem Rasen",
        "Abgesperrter Weg durch den rot und orange beleuchteten Garten in der Dämmerung",
        "Rasen mit Absperrband, Holzkreuz und gebeugter Puppe im Schein kleiner Lichter"
    ],
    "2024": [
        "Haus und Pavillon im roten Nebel unter dunkelblauem Abendhimmel",
        "Gestalt im schwarzen Kapuzenmantel steht unter gelben Laternen im roten Licht",
        "Maskierte Gestalt mit Kapuze und Klinge in der Hand, in tiefes Rot getaucht",
        "Geisterfigur mit Totenschädel und zerrissenem weißem Tuch hängt am Pavillon",
        "Verschwommene Gestalt mit Kapuze hält sich eine Klinge vors Gesicht, alles in Rot"
    ],
    "2023": [
        "Skelett steht hinter einem Eisenzaun, dahinter zieht roter Nebel am Haus vorbei",
        "Zwei dunkle Gestalten im roten Nebel vor dem Haus, davor ein helles Licht am Boden",
        "Dichter weißer Nebel zieht bei Tageslicht über Gartenzaun und Holzkreuze"
    ]
};

// Reihenfolge, in der die Nummern gezeigt werden. Das stärkste Bild zuerst
export const GALLERY_ORDER = {
    "2026": [1, 2, 4, 5, 3],
    "2025": [4, 2, 5, 1, 3],
    "2024": [2, 5, 1, 3, 4],
    "2023": [1, 2, 3]
};

/* ---- Intro ---- */
export const INTRO_CONFIG = {
    // Dauer und Kurven der Fahrt stehen in css/intro.css
    rushMs: 500, // Nach Tippen, Scrollen oder einer Taste ist das Tor in dieser Zeit durch
    probeMs: 250, // So lange wird die Bildrate jeweils gemessen
    minFps: 42 // Darunter fällt zuerst der vordere, dann der hintere Nebel weg
};

// Muss zum Breakpoint in css/bausteine.css passen
export const MOBILE_NAV_MAX_WIDTH = 920;

/* ---- Cookie-Einwilligung ----
   Gespeichert wird { choice: "granted" | "denied", time: Zeitstempel in ms }.
   Schlüssel und Dauer stehen auch in datenschutz.html (Punkt 3). */
export const CONSENT_KEY = "schattenschreck_cookie_consent_v2";
export const CONSENT_KEY_V1 = "schattenschreck_cookie_consent_v1"; // Alt: nur "granted" / "denied" ohne Zeitstempel
export const CONSENT_MONTHS = 12;
export const GTM_ID = "GTM-5DK82LGV";
