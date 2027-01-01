/* =====================================================
   INTRO: FAHRT DURCHS TOR
   Das Tor steht kurz, geht von selbst auf und die Fahrt beginnt. Tippen, Scrollen, Taste oder „Überspringen“ beendet sie.
   Zum Schluss blendet das Intro aus, darunter liegt schon der Hero.
   Ob das Tor kommt, hat js/intro-preflight.js schon vor dem ersten Bild entschieden.
===================================================== */

import { INTRO_CONFIG } from "./config.js";
import { docEl, heroSection, motionQuery, setBackgroundInert } from "./state.js";
import { easeInOutCubic, invLerp } from "./utils.js";

// Notfall-Freigabe: Seite nutzbar machen, egal in welchem Zustand das Intro hängt
export function releaseIntro() {
    docEl.classList.remove("intro-pending");
    document.body.classList.remove("intro-active");
    const introEl = document.getElementById("introScreen");
    if (introEl) introEl.hidden = true;
    setBackgroundInert(false);
}

// Schweres Tor: läuft langsam an, schwingt aus und federt minimal nach
const swing = (x) => easeInOutCubic(x) + Math.sin(invLerp(0.86, 1, x) * Math.PI) * 0.018;

export function initIntro() {
    const el = Object.fromEntries(
        ["introScreen", "torCamera", "torLinks", "torRechts", "torNebelVorne", "torNebelHinten", "introLogo", "introOpenButton"].map(
            (id) => [id, document.getElementById(id)]
        )
    );
    const { introScreen, introOpenButton } = el;

    if (Object.values(el).includes(null) || motionQuery.matches || !docEl.classList.contains("intro-pending")) {
        releaseIntro();
        return;
    }

    let done = false;
    let rafId = 0;
    let lastTime = 0;
    let total = 0; // Sekunden, die das Tor schon zu sehen ist
    let driven = 0; // Millisekunden der Fahrt. Zählt Bild für Bild: Im Hintergrund-Tab bleibt die Fahrt stehen

    document.body.classList.add("intro-active");
    docEl.classList.remove("intro-pending");
    setBackgroundInert(true);

    // Reihenfolge, in der Nebel wegfällt, wenn das Gerät nicht hinterherkommt. level: 1 = sichtbar, 0 = weg
    const fogs = [
        { el: el.torNebelVorne, level: 1, dropped: false },
        { el: el.torNebelHinten, level: 1, dropped: false }
    ];
    let probeFrames = 0;
    let probeTime = 0;
    let settleUntil = 0.5; // Der Seitenaufbau am Anfang zählt nicht mit

    function resetProbe(pause = 0) {
        probeFrames = 0;
        probeTime = 0;
        settleUntil = Math.max(settleUntil, total + pause);
    }

    function watchFrameRate(delta) {
        fogs.forEach((fog) => {
            if (!fog.dropped || fog.level === 0) return;
            fog.level = Math.max(0, fog.level - delta / 400);
            if (fog.level === 0) fog.el.hidden = true;
        });

        const next = fogs.find((fog) => !fog.dropped);
        if (!next || total < settleUntil) return;
        probeFrames += 1;
        probeTime += delta;
        if (probeTime < 600) return;
        const tooSlow = probeFrames / (probeTime / 1000) < INTRO_CONFIG.minFps;
        if (tooSlow) next.dropped = true;
        resetProbe(tooSlow ? 0.5 : 0);
    }

    // Kurven und Werte aus der Design-Vorlage. p = Fortschritt 0 bis 1, t = Sekunden seit dem Öffnen der Seite
    function draw(p, t) {
        const jolt = Math.sin(invLerp(0, 0.05, p) * Math.PI * 2) * 0.7; // Kurzer Ruck, bevor es aufgeht
        el.torLinks.style.transform = `rotateY(${jolt + swing(invLerp(0.05, 0.74, p)) * 84}deg)`;
        el.torRechts.style.transform = `rotateY(${-jolt - swing(invLerp(0.085, 0.8, p)) * 81}deg)`;

        const forward = Math.pow(invLerp(0.36, 1, p), 2.1);
        el.torCamera.style.transform = `translate3d(0, ${Math.sin(p * 9) * forward * 3}px, ${forward * 980}px)`;

        const drift = Math.sin(t * 0.05) * 60;
        el.torNebelVorne.style.transform = `translate3d(${drift - 40 * p}px, 0, 110px) scale(${1 + p * 0.7})`;
        el.torNebelHinten.style.transform = `translate3d(${-drift}px, 0, -420px) scale(1.5)`;
        el.torNebelVorne.style.opacity = (0.42 + 0.4 * Math.sin(invLerp(0.1, 1, p) * Math.PI)) * fogs[0].level;
        el.torNebelHinten.style.opacity = 0.7 * fogs[1].level;

        el.introLogo.style.opacity = 1 - invLerp(0.2, 0.45, p);
        introOpenButton.style.opacity = 1 - invLerp(0.6, 0.75, p);
        introScreen.style.opacity = 1 - invLerp(INTRO_CONFIG.revealFrom, 1, p);
    }

    function frame(now) {
        const delta = lastTime ? Math.min(Math.max(now - lastTime, 0), 500) : 0;
        lastTime = now;
        total += delta / 1000;
        if (total * 1000 > INTRO_CONFIG.waitMs) driven += delta;
        if (driven >= INTRO_CONFIG.durationMs) {
            finish();
            return;
        }
        // Manche Browser stellen beim Aktualisieren trotzdem die alte Scrollposition wieder her
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
        watchFrameRate(delta);
        draw(driven / INTRO_CONFIG.durationMs, total);
        rafId = window.requestAnimationFrame(frame);
    }

    // Überspringen: kurz ausblenden statt hart umschalten
    let skipping = false;
    function skip() {
        if (skipping || done) return;
        skipping = true;
        window.cancelAnimationFrame(rafId);
        introScreen.classList.add("is-skipping");
        window.setTimeout(finish, 260);
    }

    // Überspringt, ohne dass die Seite dahinter mitscrollt. Zoomen mit Strg + Rad bleibt möglich
    function onScrollGesture(event) {
        if (event.ctrlKey) return;
        if (event.cancelable) event.preventDefault();
        skip();
    }

    function onKeyDown(event) {
        if (event.ctrlKey || event.metaKey || event.altKey || event.key === "Shift" || /^F\d/.test(event.key)) return;
        if (event.key === "Tab") {
            event.preventDefault();
            introOpenButton.focus();
            return;
        }
        event.preventDefault();
        skip();
    }

    // Tab gewechselt: danach genau dort weitermachen und die Pause nicht als Ruckler zählen
    function onVisibilityChange() {
        lastTime = 0;
        resetProbe(0.5);
    }

    function onMotionChange(event) {
        if (event.matches) finish();
    }

    function finish() {
        if (done) return;
        done = true;
        window.cancelAnimationFrame(rafId);
        window.removeEventListener("wheel", onScrollGesture);
        window.removeEventListener("keydown", onKeyDown);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        motionQuery.removeEventListener("change", onMotionChange);

        const focusWasInside = introScreen.contains(document.activeElement);
        window.scrollTo({ top: 0, behavior: "instant" });
        releaseIntro();
        if (focusWasInside && heroSection) heroSection.focus({ preventScroll: true });
    }

    introScreen.addEventListener("click", skip);
    introScreen.addEventListener("touchmove", onScrollGesture, { passive: false });
    window.addEventListener("wheel", onScrollGesture, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionChange);
    // Rückkehr aus dem Browser-Cache bei noch laufendem Intro
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) finish();
    });

    rafId = window.requestAnimationFrame(frame);
}
