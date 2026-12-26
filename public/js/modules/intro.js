/* =====================================================
   INTRO: DAS LICHT IM NEBEL
   Eine Taschenlampe sucht im Dunkeln, findet den Schädel und geht aus. Dann geht rotes Licht an
   und jemand steht da. Dieses letzte Bild ist genau der Startbereich, das Intro blendet nur noch aus.
   Ob es läuft, hat js/intro-preflight.js schon vor dem ersten Bild entschieden. Gezeichnet wird in fog.js.
===================================================== */

import { INTRO_CONFIG } from "./config.js";
import { createFog } from "./fog.js";
import { docEl, heroSection, motionQuery, setBackgroundInert } from "./state.js";
import { ease } from "./utils.js";

const { torchOff, redOn, end, loadTimeout, minFps } = INTRO_CONFIG;

// Weg des Lichts über das Foto: Sekunde, waagerecht, senkrecht (0 bis 1). Rippen, Schulter, Schädel
const PATH = [
    [0, 0.6, 0.8],
    [0.75, 0.68, 0.6],
    [1.4, 0.3, 0.53],
    [2, 0.35, 0.285],
    [99, 0.35, 0.285]
];

// Notfall-Freigabe: Seite nutzbar machen, egal in welchem Zustand das Intro hängt
export function releaseIntro() {
    docEl.classList.remove("intro-pending");
    document.body.classList.remove("intro-active");
    const introEl = document.getElementById("introScreen");
    if (introEl) introEl.hidden = true;
    setBackgroundInert(false);
}

// Alle Werte für ein Bild. t = Sekunden seit dem Start, photo = Platz der Gestalt im Startbereich
function scene(t, width, height, photo) {
    const upright = width < height;
    // Mit dem Heranfahren höchstens 800 px, so hoch ist das Foto
    const skullHeight = Math.min(height * (upright ? 0.86 : 1.25), 727) * (1 + 0.1 * ease(1.4, 3, t));
    const skullWidth = skullHeight * 0.75;
    const left = width / 2 - skullWidth * 0.37;
    const top = height * (upright ? 0.4 : 0.44) - skullHeight * 0.3;

    const next = PATH.findIndex(([time]) => time > t);
    const [from, to] = [PATH[next - 1], PATH[next]];
    const step = ease(from[0], to[0], t);
    // Die Hand, die die Lampe hält, ist nie ganz ruhig
    const u = from[1] + (to[1] - from[1]) * step + Math.sin(t * 5.1) * 0.006;
    const v = from[2] + (to[2] - from[2]) * step + Math.sin(t * 6.3 + 1) * 0.005;

    // Die Gestalt kommt ein Stück näher und bleibt dann genau dort stehen, wo sie im Startbereich steht
    const zoom = 1 + 0.12 * (1 - ease(redOn, end, t));
    return {
        time: t + 20,
        skullBox: [left, top, skullWidth, skullHeight],
        spot: [left + u * skullWidth, top + v * skullHeight],
        radius: skullHeight * (upright ? 0.17 + 0.05 * ease(1.9, 2.6, t) : 0.2 + 0.12 * ease(1.9, 2.6, t)),
        torch: ease(0.15, 0.5, t) * (1 - ease(torchOff, torchOff + 0.22, t)),
        red: ease(redOn, redOn + 0.9, t),
        swell: ease(redOn, end - 0.1, t) ** 1.5,
        figureBox: [
            photo.left - photo.width * (zoom - 1) * 0.46,
            photo.top - photo.height * (zoom - 1) * 0.35,
            photo.width * zoom,
            photo.height * zoom
        ]
    };
}

function loadImage(img) {
    if (typeof img.decode === "function") return img.decode();
    return new Promise((resolve, reject) => {
        if (img.complete) resolve();
        img.onload = resolve;
        img.onerror = reject;
    });
}

export function initIntro() {
    const introScreen = document.getElementById("introScreen");
    const canvas = document.getElementById("introCanvas");
    const skipButton = document.getElementById("introSkip");
    const heroPhoto = document.getElementById("heroPhoto");

    if (!introScreen || !canvas || !skipButton || !heroPhoto || motionQuery.matches || !docEl.classList.contains("intro-pending")) {
        releaseIntro();
        return;
    }

    let fog = null;
    let done = false;
    let rafId = 0;
    let lastTime = 0;
    let seconds = 0; // Zählt Bild für Bild: Im Hintergrund-Tab bleibt das Intro stehen
    let elapsed = 0; // Echte Zeit: Auch auf einem sehr langsamen Gerät ist nach end + 1,5 Sekunden Schluss
    let lastGesture = 0;
    let size = { width: 0, height: 0 };
    let photo = null;
    let scale = Math.min(window.devicePixelRatio || 1, 1.25);
    let probeFrames = 0;
    let probeTime = 0;

    document.body.classList.add("intro-active");
    docEl.classList.remove("intro-pending");
    setBackgroundInert(true);

    function measure() {
        size = { width: introScreen.clientWidth, height: introScreen.clientHeight };
        photo = heroPhoto.getBoundingClientRect();
        fog.resize(size.width, size.height, scale);
    }

    // Kommt das Gerät nicht hinterher, wird gröber gezeichnet. Im Nebel fällt das kaum auf
    function watchFrameRate(delta) {
        probeFrames += 1;
        probeTime += delta;
        if (probeTime < 0.12) return;
        const fps = probeFrames / probeTime;
        if (fps < minFps && scale > 0.4) {
            // Je langsamer das Gerät, desto größer der Schritt nach unten
            scale = Math.max(0.4, scale * Math.min(0.75, Math.sqrt(fps / 60)));
            measure();
        }
        probeFrames = 0;
        probeTime = 0;
    }

    function frame(now) {
        const delta = lastTime ? (now - lastTime) / 1000 : 0;
        lastTime = now;
        elapsed += delta;
        seconds += Math.min(delta, 0.1); // Nach einem Hänger geht es weiter, statt zu springen
        if (seconds >= end || elapsed >= end + 1.5) {
            finish();
            return;
        }
        // Manche Browser stellen beim Aktualisieren trotzdem die alte Scrollposition wieder her
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
        if (delta) watchFrameRate(delta);
        fog.draw(scene(seconds, size.width, size.height, photo));
        rafId = window.requestAnimationFrame(frame);
    }

    // Erste Geste: gleich zum roten Licht. Zweite Geste: Seite sofort zeigen
    function hurry() {
        const now = performance.now();
        if (now - lastGesture < 500) {
            lastGesture = now; // Ein Schwung am Mausrad oder ein Wisch zählt nur einmal
            return;
        }
        lastGesture = now;
        if (fog && seconds < torchOff) seconds = torchOff;
        else finish();
    }

    function onScrollGesture(event) {
        if (event.ctrlKey) return; // Zoomen mit Strg + Rad bleibt möglich
        if (event.cancelable) event.preventDefault();
        hurry();
    }

    function onPointerDown(event) {
        if (!skipButton.contains(event.target)) hurry();
    }

    function onKeyDown(event) {
        if (event.ctrlKey || event.metaKey || event.altKey || event.key === "Shift") return;
        if (event.key === "Tab") {
            event.preventDefault();
            skipButton.focus();
        } else if (event.key === "Escape") {
            finish();
        } else if (document.activeElement !== skipButton) {
            event.preventDefault();
            hurry();
        }
    }

    function onVisibilityChange() {
        lastTime = 0;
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
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        motionQuery.removeEventListener("change", onMotionChange);

        const focusWasInside = introScreen.contains(document.activeElement);
        window.scrollTo({ top: 0, behavior: "instant" });
        docEl.classList.remove("intro-pending");
        document.body.classList.remove("intro-active");
        setBackgroundInert(false);
        if (focusWasInside && heroSection) heroSection.focus({ preventScroll: true });

        // Die Seite ist schon bedienbar, das letzte Bild blendet nur noch aus
        introScreen.classList.add("is-leaving");
        window.setTimeout(() => {
            introScreen.hidden = true;
            if (fog) fog.release();
        }, 700);
    }

    function onResize() {
        if (fog && introScreen.clientWidth !== size.width) measure();
    }

    skipButton.addEventListener("click", finish);
    introScreen.addEventListener("pointerdown", onPointerDown);
    introScreen.addEventListener("touchmove", onScrollGesture, { passive: false });
    canvas.addEventListener("webglcontextlost", finish);
    window.addEventListener("wheel", onScrollGesture, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionChange);
    // Rückkehr aus dem Browser-Cache bei noch laufendem Intro
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) finish();
    });

    // Bei sehr langsamem Netz lieber gleich die Seite zeigen als lange Schwarz
    const giveUp = window.setTimeout(finish, loadTimeout);
    const skull = new Image();
    skull.src = "/images/intro/schaedel.webp";
    Promise.all([loadImage(skull), loadImage(heroPhoto)]).then(() => {
        window.clearTimeout(giveUp);
        if (done) return;
        fog = createFog(canvas, skull, heroPhoto);
        if (!fog) {
            finish();
            return;
        }
        measure();
        rafId = window.requestAnimationFrame(frame);
    }).catch(finish);
}
