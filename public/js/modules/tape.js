/* =====================================================
   FLATTERBAND: FEINE WELLE
   Zeichnet das Band auf ein kleines Canvas. Schnelles Scrollen macht die Welle kurz stärker.
   Ohne JavaScript oder bei reduzierter Bewegung bleibt das ruhige Band aus layout.css.
===================================================== */

import { motionQuery } from "./state.js";
import { clamp, getScrollY } from "./utils.js";

const BAND = 16; // Höhe des Bands
const MARGIN = 14; // Platz für die Welle oben und unten
const PERIOD = 62; // Ein heller und ein roter Streifen
const STEP = 8; // Abstand der Stützpunkte entlang der Welle

export function initTape() {
    const tape = document.querySelector(".tape");
    if (!tape || !("IntersectionObserver" in window)) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let rafId = 0;
    let visible = false;
    let strength = 1; // 1 = ruhig, bis 4 beim schnellen Scrollen
    let lastY = getScrollY();
    let lastTime = 0;
    let phase = 0;

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = tape.offsetWidth;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round((BAND + MARGIN * 2) * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    const wave = (x) =>
        MARGIN + strength * (1.8 * Math.sin(x / 150 + phase) + 0.9 * Math.sin(x / 61 - phase * 1.4));

    // Fläche zwischen zwei Stellen der Oberkante; unten um lean versetzt, das ergibt die schrägen Streifen
    function strip(from, to, lean) {
        ctx.beginPath();
        for (let x = from; x < to; x += STEP) ctx.lineTo(x, wave(x));
        ctx.lineTo(to, wave(to));
        for (let x = to; x > from; x -= STEP) ctx.lineTo(x + lean, wave(x + lean) + BAND);
        ctx.lineTo(from + lean, wave(from + lean) + BAND);
        ctx.fill();
    }

    function draw() {
        ctx.clearRect(0, 0, width, BAND + MARGIN * 2);
        ctx.fillStyle = "#e9e2d6";
        strip(0, width, 0);
        ctx.fillStyle = "#c20d18";
        for (let x = -PERIOD; x < width + PERIOD; x += PERIOD) strip(x, x + PERIOD / 2, BAND);
    }

    function frame(now) {
        const seconds = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const y = getScrollY();
        const speed = seconds > 0 ? Math.abs(y - lastY) / seconds : 0;
        lastY = y;
        const target = clamp(speed / 900, 1, 4);
        strength += (target - strength) * (target > strength ? 0.12 : 0.035);
        phase += seconds * 1.5;
        draw();
        rafId = window.requestAnimationFrame(frame);
    }

    function update() {
        window.cancelAnimationFrame(rafId);
        const run = visible && !motionQuery.matches;
        tape.classList.toggle("is-waving", !motionQuery.matches);
        if (run) {
            lastTime = window.performance.now();
            lastY = getScrollY();
            rafId = window.requestAnimationFrame(frame);
        }
    }

    tape.appendChild(canvas);
    resize();
    draw();
    window.addEventListener("resize", () => {
        if (tape.offsetWidth === width) return; // Nur die Adressleiste: Das Band bleibt, wie es ist
        resize();
        draw();
    }, { passive: true });
    motionQuery.addEventListener("change", update);
    new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        update();
    }).observe(tape);
}
