/* =====================================================
   SCROLL-ZUSTÄNDE, AUFTRITT VON FOTOS UND ÜBERSCHRIFTEN
===================================================== */

import {
    header,
    heroSection,
    mainElement,
    motionQuery,
    setBackgroundInert,
    setScrollLock,
    state
} from "./state.js";
import { getScrollY } from "./utils.js";

export function initScrollAndReveal() {
    const backTop = document.getElementById("backTop");
    let scrollTicking = false;

    function updateScrollState() {
        const y = Math.max(0, getScrollY());

        if (header) {
            header.classList.toggle("scrolled", y > 20);
        }

        if (backTop) {
            backTop.classList.toggle("visible", y > 600);
        }
    }

    // Initialen Zustand sofort ohne Transition setzen
    updateScrollState();

    window.requestAnimationFrame(() => {
        if (header) header.classList.add("transitions-ready");
        if (backTop) backTop.classList.add("transitions-ready");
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

    if (backTop) {
        backTop.addEventListener("click", () => {
            window.scrollTo({
                top: 0,
                behavior: state.reduceMotion ? "auto" : "smooth"
            });
            if (mainElement) {
                mainElement.focus({ preventScroll: true });
            }
        });
    }

    if ("IntersectionObserver" in window && heroSection) {
        const heroObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    heroSection.classList.toggle("is-offscreen", !entry.isIntersecting);
                });
            },
            { threshold: 0 }
        );
        heroObserver.observe(heroSection);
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

/* Fotos kommen aus der Dunkelheit, Überschriften schieben sich hinter einer Kante hoch.
   Beides einmalig und nur für Elemente, die beim Laden noch unterhalb des Bildschirms liegen.
   Fließtext, Infos und Warnhinweis sind nie davon betroffen. */
function initEntrances() {
    const photos = document.querySelectorAll(".experience-stage, .experience-photo, .year-panels, .join-photo");
    const titles = document.querySelectorAll("main .section-title");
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

    titles.forEach((title) => {
        if (!isBelow(title)) return;
        const line = document.createElement("span");
        line.className = "title-line";
        line.append(...title.childNodes);
        title.append(line);
        title.classList.add("from-below", "is-pending");
        pending.add(title);
    });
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
