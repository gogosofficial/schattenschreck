/* =====================================================
   KOPFZEILE UND AUFTRITT DER FOTOS
===================================================== */

import {
    header,
    heroSection,
    motionQuery,
    setBackgroundInert,
    setScrollLock,
    state
} from "./state.js";
import { getScrollY } from "./utils.js";

export function initScrollAndReveal() {
    let scrollTicking = false;

    function updateScrollState() {
        const y = Math.max(0, getScrollY());

        if (header) {
            header.classList.toggle("scrolled", y > 20);
        }
    }

    // Initialen Zustand sofort ohne Transition setzen
    updateScrollState();

    window.requestAnimationFrame(() => {
        if (header) header.classList.add("transitions-ready");
    });

    window.addEventListener(
        "scroll",
        () => {
            if (scrollTicking) return;
            scrollTicking = true;
            window.requestAnimationFrame(() => {
                updateScrollState();
                scrollTicking = false;
            });
        },
        { passive: true }
    );

    // Außer Sicht steht der Nebel im Startbereich still
    if ("IntersectionObserver" in window && heroSection) {
        new IntersectionObserver((entries) => {
            heroSection.classList.toggle("is-offscreen", !entries.at(-1).isIntersecting);
        }).observe(heroSection);
    }

    initEntrances();

    // Browser stellt die Seite aus dem Zwischenspeicher wieder her: Sperren lösen
    window.addEventListener("pageshow", (event) => {
        updateScrollState();
        if (event.persisted && !state.openOverlay) {
            setBackgroundInert(false);
            setScrollLock(false);
        }
    });
}

/* Fotos kommen aus der Dunkelheit. Einmalig und nur für Elemente, die beim Laden noch unterhalb des Bildschirms liegen.
   Fließtext, Infos und Warnhinweis sind nie davon betroffen. */
function initEntrances() {
    const photos = document.querySelectorAll(".scene img, .shots, .newsletter-photo, .join-photo");
    if (state.reduceMotion || !("IntersectionObserver" in window)) return;

    const pending = new Set();
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) show(entry.target);
            });
        },
        // Nach oben fast unbegrenzt: Was beim schnellen Springen übersprungen wurde, erscheint trotzdem
        { rootMargin: "100000px 0px -12% 0px" }
    );

    function show(el) {
        el.classList.remove("is-pending");
        pending.delete(el);
        observer.unobserve(el);
    }

    const isBelow = (el) => el.getBoundingClientRect().top > window.innerHeight;

    photos.forEach((photo) => {
        if (!isBelow(photo)) return;
        photo.classList.add("from-dark", "is-pending");
        pending.add(photo);
    });
    pending.forEach((el) => observer.observe(el));

    motionQuery.addEventListener("change", (event) => {
        if (event.matches) pending.forEach(show);
    });
}
