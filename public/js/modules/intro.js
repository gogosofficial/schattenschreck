/* =====================================================
   INTRO: FAHRT DURCHS TOR
   Die Bewegung selbst steht als CSS-Animation in css/intro.css. Sie startet, sobald js/intro-preflight.js die
   Klasse tor-auf setzt, also auch ohne dieses Modul. Hier: Tippen, Klicken, Scrollen oder eine Taste
   beschleunigt (bricht nicht ab), Nebel weglassen auf langsamen Geräten, am Ende aufräumen.
===================================================== */

import { INTRO_CONFIG } from "./config.js";
import { docEl, motionQuery, setBackgroundInert } from "./state.js";

// Notfall-Freigabe: Seite nutzbar machen, egal in welchem Zustand das Intro hängt
export function releaseIntro() {
    docEl.classList.remove("intro-pending", "tor-auf", "tor-eingabe");
    document.body.classList.remove("intro-active");
    const introEl = document.getElementById("introScreen");
    if (introEl) introEl.hidden = true;
    setBackgroundInert(false);
}

export function initIntro() {
    const screen = document.getElementById("introScreen");
    if (!screen || motionQuery.matches || !docEl.classList.contains("intro-pending")) {
        releaseIntro();
        return;
    }

    let done = false;
    let rushed = false;

    document.body.classList.add("intro-active");
    setBackgroundInert(true);

    const animations = () => (screen.getAnimations ? screen.getAnimations({ subtree: true }) : []);
    const fade = () => animations().find((animation) => animation.animationName === "tor-ende");

    // Jede Eingabe stößt das Tor ganz auf: Alles, was noch kommt, läuft in rushMs ab
    function rush() {
        if (rushed || done || !docEl.classList.contains("tor-auf")) return;
        const end = fade();
        if (!end) {
            finish(); // Sehr alter Browser ohne getAnimations
            return;
        }
        rushed = true;
        animations().forEach((animation) => {
            const wing = /^tor-(links|rechts)$/.test(animation.animationName);
            const reference = wing ? animation : end;
            const left = reference.effect.getComputedTiming().endTime - (reference.currentTime || 0);
            // Die Flügel sind nach der Hälfte der Zeit ganz offen, erst danach erscheint die Seite
            const rate = left / (INTRO_CONFIG.rushMs * (wing ? 0.5 : 1));
            if (rate > 1) animation.updatePlaybackRate(rate);
        });
    }

    // Die Seite dahinter darf von der Eingabe nichts abbekommen. Zoomen mit Strg + Rad bleibt möglich
    function onGesture(event) {
        if (event.ctrlKey) return;
        if (event.cancelable) event.preventDefault();
        rush();
    }

    function onKeyDown(event) {
        if (event.ctrlKey || event.metaKey || event.altKey || event.key === "Shift" || /^F\d/.test(event.key)) return;
        event.preventDefault();
        rush();
    }

    // Kommt das Gerät nicht hinterher, fällt erst der vordere, dann der hintere Nebel weg
    const fogs = [document.getElementById("torNebelVorne"), document.getElementById("torNebelHinten")];
    let frames = 0;
    let since = 0;
    function watchFrameRate(now) {
        if (done || !fogs.length) return;
        if (!docEl.classList.contains("tor-auf") || !since) {
            since = now;
            frames = 0;
        } else if (now - since >= INTRO_CONFIG.probeMs) {
            if (frames / ((now - since) / 1000) < INTRO_CONFIG.minFps) fogs.shift().hidden = true;
            since = now;
            frames = 0;
        }
        frames += 1;
        window.requestAnimationFrame(watchFrameRate);
    }

    function onAnimationEnd(event) {
        if (event.animationName === "tor-ende") finish();
    }

    function onMotionChange(event) {
        if (event.matches) finish();
    }

    // Wer mehrmals tippt, trifft nach dem Tor nicht aus Versehen einen Link
    function swallowClicks() {
        const stop = (event) => { event.preventDefault(); event.stopPropagation(); };
        window.addEventListener("click", stop, true);
        window.setTimeout(() => window.removeEventListener("click", stop, true), 300);
    }

    function finish() {
        if (done) return;
        done = true;
        window.removeEventListener("wheel", onGesture);
        window.removeEventListener("keydown", onKeyDown);
        motionQuery.removeEventListener("change", onMotionChange);
        if (rushed) swallowClicks();
        window.scrollTo({ top: 0, behavior: "instant" });
        releaseIntro();
    }

    screen.addEventListener("pointerdown", rush);
    screen.addEventListener("click", rush);
    screen.addEventListener("touchmove", onGesture, { passive: false });
    screen.addEventListener("animationend", onAnimationEnd);
    window.addEventListener("wheel", onGesture, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    motionQuery.addEventListener("change", onMotionChange);
    // Rückkehr aus dem Browser-Cache bei noch laufendem Intro
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) finish();
    });
    // Das Tor kommt doch nicht, weil seine Bilder zu lange brauchen (js/intro-preflight.js)
    window.addEventListener("tor-entfaellt", finish);
    // Schon vor dem Laden dieses Moduls getippt oder gescrollt
    if (docEl.classList.contains("tor-eingabe")) rush();

    window.requestAnimationFrame(watchFrameRate);
}
