/* =====================================================
   COUNTDOWN (OHNE DATUMSWIEDERHOLUNG & OHNE HÖHENSPRUNG)
===================================================== */

import { EVENT_CONFIG } from "./config.js";
import { docEl } from "./state.js";

// Kalendertag in deutscher Zeit als vergleichbarer Text, z. B. "2027-10-31"
const berlinDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
});

export function initCountdown() {
    const sectionEl = document.getElementById("countdownSection");
    const daysEl = document.getElementById("days");
    const hoursEl = document.getElementById("hours");
    const minutesEl = document.getElementById("minutes");
    const secondsEl = document.getElementById("seconds");
    const statusEl = document.getElementById("countdownStatus");
    const headerEl = document.getElementById("countdownHeader");
    const numbersEl = document.getElementById("countdownNumbers");
    const overEl = document.getElementById("countdownOver");

    if (!sectionEl || !daysEl || !hoursEl || !minutesEl || !secondsEl || !statusEl) {
        docEl.classList.add("countdown-failed");
        return;
    }

    const startTimeMs = new Date(EVENT_CONFIG.startIso).getTime();
    const lastEntryMs = new Date(EVENT_CONFIG.lastEntryIso).getTime();
    if (Number.isNaN(startTimeMs)) {
        docEl.classList.add("countdown-failed");
        return;
    }

    const prevValues = {
        days: "",
        hours: "",
        minutes: "",
        seconds: "",
        status: ""
    };

    function setTextIfChanged(el, key, nextVal) {
        if (prevValues[key] !== nextVal) {
            prevValues[key] = nextVal;
            el.textContent = nextVal;
        }
    }

    function setStatusMessage(message) {
        if (!message) {
            statusEl.hidden = true;
            setTextIfChanged(statusEl, "status", "");
        } else {
            statusEl.hidden = false;
            setTextIfChanged(statusEl, "status", message);
        }
    }

    function formatNumber(value) {
        return String(Math.max(0, value)).padStart(2, "0");
    }

    // Ab dem Folgetag: Dank mit Links statt Zahlen
    function showOver() {
        [headerEl, numbersEl].forEach((el) => {
            if (el) el.hidden = true;
        });
        if (overEl) overEl.hidden = false;
    }

    // Liefert false, sobald sich nichts mehr ändern kann
    function updateCountdown() {
        const now = Date.now();
        const difference = startTimeMs - now;

        if (difference <= 0) {
            if (berlinDay.format(now) > berlinDay.format(startTimeMs)) {
                showOver();
                return false;
            }

            setTextIfChanged(daysEl, "days", "00");
            setTextIfChanged(hoursEl, "hours", "00");
            setTextIfChanged(minutesEl, "minutes", "00");
            setTextIfChanged(secondsEl, "seconds", "00");

            if (!Number.isNaN(lastEntryMs) && now < lastEntryMs) {
                setStatusMessage("Es geht los – der Einlass ist geöffnet!");
                return true;
            }

            setStatusMessage("Der Einlass für heute ist beendet.");
            return true;
        }

        // Vor Veranstaltungsbeginn keine weitere Datums-/Uhrzeitzeile anzeigen
        setStatusMessage("");

        const totalSeconds = Math.floor(difference / 1000);
        const d = Math.floor(totalSeconds / 86400);
        const h = Math.floor((totalSeconds % 86400) / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;

        setTextIfChanged(daysEl, "days", formatNumber(d));
        setTextIfChanged(hoursEl, "hours", formatNumber(h));
        setTextIfChanged(minutesEl, "minutes", formatNumber(m));
        setTextIfChanged(secondsEl, "seconds", formatNumber(s));

        return true;
    }

    const shouldKeepRunning = updateCountdown();
    let intervalId = null;

    if (shouldKeepRunning) {
        intervalId = window.setInterval(() => {
            if (!updateCountdown() && intervalId) {
                window.clearInterval(intervalId);
                intervalId = null;
            }
        }, 1000);

        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") {
                if (!updateCountdown() && intervalId) {
                    window.clearInterval(intervalId);
                    intervalId = null;
                }
            }
        });
    }
}
