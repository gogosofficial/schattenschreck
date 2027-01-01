/* =====================================================
   DER VERSTECKTE SCHRECKMOMENT
   Hinter dem Zaun am Seitenende glimmen zwei Augen. Antippen: Das Skelett kommt nach vorn und ist wieder weg.
   Ohne Ton, eine einzige Bewegung, kein Flackern. Bei reduzierter Bewegung erscheint es ruhig.
===================================================== */

import { state } from "./state.js";

export function initSchreck() {
    const button = document.getElementById("augen");
    const scene = document.getElementById("schreck");
    if (!button || !scene) return;
    const image = scene.querySelector("img");
    let running = false;

    // Das Bild erst holen, wenn der Zaun in die Nähe kommt
    new IntersectionObserver((entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        image.src = image.dataset.src;
        observer.disconnect();
    }, { rootMargin: "400px" }).observe(button);

    button.addEventListener("click", async () => {
        if (running) return;
        running = true;
        try { await image.decode(); } catch (_) { /* Dann eben ohne Bild */ }
        scene.hidden = false;
        const calm = state.reduceMotion;
        const end = () => { scene.hidden = true; running = false; };
        scene.animate(
            calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
                : [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }],
            { duration: calm ? 2200 : 1500, fill: "both" }
        ).onfinish = end;
        if (!calm) {
            image.animate(
                [
                    { transform: "translate3d(0, 12%, 0) scale(0.35)", easing: "cubic-bezier(0.7, 0, 0.9, 0.4)" },
                    { transform: "translate3d(0, 0, 0) scale(1.5)", offset: 0.24, easing: "ease-out" },
                    { transform: "translate3d(0, 2%, 0) scale(1.62)" }
                ],
                { duration: 1500, fill: "both" }
            );
        }
        document.getElementById("schreckText").textContent = "Erwischt. Das war nur das Skelett vom Gartenzaun.";
    });
}
