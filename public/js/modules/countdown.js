/* =====================================================
   COUNTDOWN (OHNE DATUMSWIEDERHOLUNG & OHNE HÖHENSPRUNG)
===================================================== */

import { EVENT_CONFIG } from "./config.js";
import { docEl } from "./state.js";

export function initCountdown() {
    const sectionEl = document.getElementById("countdownSection");
    const daysEl = document.getElementById("days");
    const hoursEl = document.getElementById("hours");
    const minutesEl = document.getElementById("minutes");
    const secondsEl = document.getElementById("seconds");
    const statusEl = document.getElementById("countdownStatus");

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

    function updateCountdown() {
        const now = Date.now();
        const difference = startTimeMs - now;

        if (difference <= 0) {
            setTextIfChanged(daysEl, "days", "00");
            setTextIfChanged(hoursEl, "hours", "00");
            setTextIfChanged(minutesEl, "minutes", "00");
            setTextIfChanged(secondsEl, "seconds", "00");

            if (!Number.isNaN(lastEntryMs) && now < lastEntryMs) {
                setStatusMessage("Es geht los – der Einlass ist geöffnet!");
                return true;
            }

            setStatusMessage("Der Einlass für heute ist beendet.");
            return false;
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
