/* =====================================================
   COUNTDOWN: EINE ZEILE UNTER DEM DATUM
   Zählt ganze Tage nach deutscher Zeit. Am Eventtag steht hier, ob der Einlass offen ist.
===================================================== */

import { EVENT_CONFIG } from "./config.js";

const DAY = 86400000;
const berlin = (options) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", ...options });
const dayFormat = berlin({ year: "numeric", month: "2-digit", day: "2-digit" });
const hourFormat = berlin({ hour: "numeric", hourCycle: "h23" });

const start = new Date(EVENT_CONFIG.startIso);
const lastEntry = new Date(EVENT_CONFIG.lastEntryIso);

function message(now) {
    const days = Math.round((Date.parse(dayFormat.format(start)) - Date.parse(dayFormat.format(now))) / DAY);
    if (days > 1) return `Noch ${days} Tage`;
    if (days === 1) return "Morgen ist es so weit.";
    if (days < 0) return "Danke an alle, die dabei waren!";
    if (now < start) return `Heute ab ${Number(hourFormat.format(start))} Uhr`;
    return now < lastEntry ? "Der Einlass ist geöffnet." : "Der Einlass für heute ist beendet.";
}

export function initCountdown() {
    const el = document.getElementById("countdown");
    if (!el) return;

    function update() {
        const text = message(new Date());
        if (el.textContent !== text) el.textContent = text;
    }

    update();
    window.setInterval(update, 20000);
    document.addEventListener("visibilitychange", update);
}
