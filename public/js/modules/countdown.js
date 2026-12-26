/* =====================================================
   COUNTDOWN (OHNE DATUMSWIEDERHOLUNG & OHNE HÖHENSPRUNG)
===================================================== */

import { EVENT_CONFIG } from "./config.js";
import { docEl, state } from "./state.js";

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

    // Ziffern, die sich ändern, gleiten nach oben weg, die neuen von unten nach
    function setNumber(el, key, nextVal) {
        const prevVal = prevValues[key];
        if (prevVal === nextVal) return;
        prevValues[key] = nextVal;

        const canAnimate =
            prevVal.length === nextVal.length &&
            !state.reduceMotion &&
            document.visibilityState === "visible" &&
            typeof el.animate === "function";
        if (!canAnimate) {
            el.textContent = nextVal;
            return;
        }

        el.textContent = "";
        [...nextVal].forEach((digit, i) => {
            const cell = document.createElement("span");
            cell.className = "digit";
            const current = document.createElement("span");
            current.textContent = digit;
            cell.append(current);
            el.append(cell);
            if (digit === prevVal[i]) return;

            const old = document.createElement("span");
            old.className = "digit-old";
            old.textContent = prevVal[i];
            cell.append(old);
            const timing = { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" };
            current.animate([{ transform: "translateY(70%)", opacity: 0 }, { transform: "none", opacity: 1 }], timing);
            old.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-70%)", opacity: 0 }], timing).onfinish = () => old.remove();
        });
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

            setNumber(daysEl, "days", "00");
            setNumber(hoursEl, "hours", "00");
            setNumber(minutesEl, "minutes", "00");
            setNumber(secondsEl, "seconds", "00");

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

        setNumber(daysEl, "days", formatNumber(d));
        setNumber(hoursEl, "hours", formatNumber(h));
        setNumber(minutesEl, "minutes", formatNumber(m));
        setNumber(secondsEl, "seconds", formatNumber(s));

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
