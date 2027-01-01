/* =====================================================
   COUNTDOWN IM EINSTIEG
   Vor dem Event: Tage, Stunden, Minuten, Sekunden. Ab Beginn: „Heute Nacht“. Ab dem nächsten Tag (deutsche Zeit): Dank.
===================================================== */

import { EVENT_CONFIG } from "./config.js";

const berlinDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" });

export function initCountdown() {
    const box = document.getElementById("countdown");
    if (!box) return;
    const numbers = document.getElementById("countdownZahlen");
    const message = document.getElementById("countdownText");
    const cells = ["days", "hours", "minutes", "seconds"].map((id) => document.getElementById(id));
    const start = Date.parse(EVENT_CONFIG.startIso);

    function say(text) {
        numbers.hidden = true;
        message.hidden = false;
        if (message.textContent !== text) message.textContent = text;
    }

    // Liefert false, sobald sich nichts mehr ändern kann
    function update() {
        const now = Date.now();
        if (now >= start) {
            const over = berlinDay.format(now) > berlinDay.format(start);
            say(over ? "Danke für die erste Nacht in Bad Segeberg!" : "Heute Nacht in Bad Segeberg!");
            return !over;
        }
        const s = Math.floor((start - now) / 1000);
        [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((value, i) => {
            const text = i ? String(value).padStart(2, "0") : String(value);
            if (cells[i].textContent === text) return;
            // Jede Ziffer bekommt ihren eigenen, gleich breiten Platz. So wackelt beim Zählen nichts
            cells[i].replaceChildren(...Array.from(text, (digit) => Object.assign(document.createElement("span"), { textContent: digit })));
        });
        cells[0].nextElementSibling.textContent = cells[0].textContent === "1" ? "Tag" : "Tage";
        numbers.hidden = false;
        message.hidden = true;
        return true;
    }

    if (!update()) return;
    const timer = window.setInterval(() => { if (!update()) window.clearInterval(timer); }, 1000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") update(); });
}
