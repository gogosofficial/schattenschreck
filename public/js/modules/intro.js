/* =====================================================
   INTRO: FAHRT DURCHS TOR
   Das Tor steht still, der Nebel zieht. Eine Geste oder Taste startet die ganze Fahrt.
   Zum Schluss blendet das Intro aus, darunter liegt schon der Hero.
===================================================== */

import { INTRO_CONFIG } from "./config.js";
import { docEl, heroSection, motionQuery, setBackgroundInert } from "./state.js";
import { easeInOutCubic, getScrollY, invLerp } from "./utils.js";

// Notfall-Freigabe: Seite nutzbar machen, egal in welchem Zustand das Intro hängt
export function releaseIntro() {
    docEl.classList.remove("intro-pending");
    document.body.classList.remove("intro-active");
    const introEl = document.getElementById("introScreen");
    if (introEl) introEl.hidden = true;
    setBackgroundInert(false);
}

function hasSeenIntro() {
    if (INTRO_CONFIG.forceAlwaysShowInDev) return false;
    try {
        return window.sessionStorage.getItem(INTRO_CONFIG.sessionKey) === "1";
    } catch (_) {
        return false;
    }
}

export function initIntro() {
    const el = Object.fromEntries(
        ["introScreen", "torCamera", "torLinks", "torRechts", "torNebelVorne", "torNebelHinten", "introLogo", "introHint", "introOpenButton"].map(
            (id) => [id, document.getElementById(id)]
        )
    );
    const { introScreen, introOpenButton } = el;
    const hasHash = window.location.hash.length > 1;
    const wasPreparedInHead = docEl.classList.contains("intro-pending");

    if (
        Object.values(el).includes(null) ||
        motionQuery.matches ||
        hasSeenIntro() ||
        hasHash ||
        getScrollY() > 10 ||
        (!wasPreparedInHead && !INTRO_CONFIG.forceAlwaysShowInDev)
    ) {
        releaseIntro();
        return;
    }

    const post = introScreen.querySelector(".tor-pfosten");
    const openedAt = window.performance.now();
    let startedAt = 0; // 0 = Tor steht noch
    let done = false;
    let rafId = 0;

    document.body.classList.add("intro-active");
    docEl.classList.remove("intro-pending");
    setBackgroundInert(true);

    // Kurven und Werte aus der Vorlage. p = Fortschritt 0 bis 1, t = Sekunden seit dem Öffnen der Seite
    function draw(p, t) {
        const left = easeInOutCubic(invLerp(0.05, 0.8, p));
        const right = easeInOutCubic(invLerp(0.09, 0.86, p));
        const jolt = Math.sin(invLerp(0, 0.07, p) * Math.PI) * 1.2; // Kurzer Ruck, bevor es aufgeht
        el.torLinks.style.transform = `rotateY(${jolt + left * 80}deg)`;
        el.torRechts.style.transform = `rotateY(${-jolt * 0.6 - right * 74}deg)`;
        el.torCamera.style.transform = `translateZ(${Math.pow(invLerp(0.4, 1, p), 2) * 760}px)`;

        // Zieht mit 9 bzw. 6 px pro Sekunde und kehrt weich um, bevor der Bildrand frei würde
        const room = window.innerWidth * 0.3;
        const drift = (speed) => Math.sin((t * speed) / room) * room;
        el.torNebelVorne.style.transform = `translate3d(${p * 40 - drift(9)}px, ${-p * 60}px, 90px) scale(${1 + p * 0.9})`;
        el.torNebelHinten.style.transform = `translate3d(${drift(6)}px, 0, -300px) scale(${1.3 + p * 0.4})`;
        el.torNebelVorne.style.opacity = 0.45 + 0.5 * Math.sin(invLerp(0.1, 1, p) * Math.PI);

        el.introLogo.style.opacity = 1 - invLerp(0.3, 0.6, p);
        el.introHint.style.opacity = 1 - invLerp(0, 0.12, p);
        // Einzeln statt am Tor als Ganzem: Deckkraft auf dem Elternelement würde die räumliche Tiefe plattdrücken
        const gate = 1 - invLerp(0.84, 0.97, p);
        [post, el.torLinks, el.torRechts].forEach((part) => {
            part.style.opacity = gate;
        });
        introScreen.style.opacity = 1 - invLerp(INTRO_CONFIG.revealFrom, 1, p);
    }

    function frame(now) {
        const p = startedAt ? invLerp(0, INTRO_CONFIG.durationMs, now - startedAt) : 0;
        if (p >= 1) {
            finish(true);
            return;
        }
        draw(p, (now - openedAt) / 1000);
        rafId = window.requestAnimationFrame(frame);
    }

    function start() {
        if (!startedAt) startedAt = window.performance.now();
    }

    function onKeyDown(event) {
        if (event.ctrlKey || event.metaKey || event.altKey || event.key === "Shift") return;
        if (event.key === "Tab") {
            event.preventDefault();
            introOpenButton.focus();
            return;
        }
        // Enter und Leertaste auf dem Knopf öffnen die Seite direkt (click)
        if (document.activeElement === introOpenButton && (event.key === "Enter" || event.key === " ")) return;
        event.preventDefault();
        start();
    }

    // Der Browser stellt nachträglich eine tiefere Scrollposition wieder her: Intro lautlos beenden
    function onScroll() {
        if (getScrollY() > 40) finish(false);
    }

    function onMotionChange(event) {
        if (event.matches) finish(true);
    }

    function finish(markAsSeen) {
        if (done) return;
        done = true;
        window.cancelAnimationFrame(rafId);
        introScreen.removeEventListener("pointerdown", start);
        window.removeEventListener("wheel", start);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("scroll", onScroll);
        motionQuery.removeEventListener("change", onMotionChange);

        if (markAsSeen) {
            try {
                window.sessionStorage.setItem(INTRO_CONFIG.sessionKey, "1");
            } catch (_) {
                // SessionStorage optional
            }
        }

        const focusWasInside = introScreen.contains(document.activeElement);
        releaseIntro();
        if (focusWasInside && heroSection) heroSection.focus({ preventScroll: true });
    }

    introOpenButton.addEventListener("click", () => finish(true));
    introScreen.addEventListener("pointerdown", start);
    window.addEventListener("wheel", start, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    motionQuery.addEventListener("change", onMotionChange);
    // Rückkehr aus dem Browser-Cache bei noch laufendem Intro
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) finish(false);
    });

    rafId = window.requestAnimationFrame(frame);
}
