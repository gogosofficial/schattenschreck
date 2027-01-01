/* =====================================================
   GEMEINSAMER ZUSTAND
   Einzige Stelle für: reduceMotion, das offene Overlay,
   inert-Status des Hintergrunds und die Scroll-Sperre.
===================================================== */

export const docEl = document.documentElement;
export const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

export const header = document.getElementById("header");
export const mainElement = document.querySelector("main");
export const footerElement = document.getElementById("footer");
export const cookieBanner = document.getElementById("cookieBanner");
export const heroSection = document.getElementById("inhalt");

export const state = {
    reduceMotion: motionQuery.matches,
    openOverlay: null // Offenes Overlay (Menü, Dialog, Galerie) oder null; gesetzt von overlays.js
};

motionQuery.addEventListener("change", (event) => {
    state.reduceMotion = event.matches;
});

const supportsScrollbarGutter =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("scrollbar-gutter: stable");

export function setScrollLock(lock) {
    if (lock) {
        if (!supportsScrollbarGutter) {
            const scrollbarWidth = window.innerWidth - docEl.clientWidth;
            if (scrollbarWidth > 0) {
                docEl.style.setProperty("--modal-padding-compensation", `${scrollbarWidth}px`);
            }
        }
        document.body.classList.add("overlay-locked");
    } else {
        document.body.classList.remove("overlay-locked");
        docEl.style.setProperty("--modal-padding-compensation", "0px");
    }
}

function setElementInert(el, value) {
    if (!el) return;
    if (value) {
        el.setAttribute("inert", "");
        el.setAttribute("aria-hidden", "true");
    } else {
        el.removeAttribute("inert");
        el.removeAttribute("aria-hidden");
    }
}

// Hintergrund für Overlays und Intro sperren bzw. freigeben.
// Der Cookie-Banner liegt außerhalb von Header/Main/Footer und folgt dem Footer.
export function setBackgroundInert(value, { includeHeader = true } = {}) {
    if (includeHeader) setElementInert(header, value);
    setElementInert(mainElement, value);
    setElementInert(footerElement, value);
    setElementInert(cookieBanner, value);
    document.querySelectorAll(".sprung, .augen-platz").forEach((el) => setElementInert(el, value));
}

export function isBackgroundInert() {
    return Boolean(footerElement && footerElement.hasAttribute("inert"));
}
