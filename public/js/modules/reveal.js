/* =====================================================
   KOPFZEILE, NACH-OBEN-KNOPF UND AUFTRITT DER FOTOS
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

    // Startseite: Oben steht schon das große Logo. Das kleine in der Kopfzeile kommt erst, wenn es weggescrollt ist
    const heroLogo = document.querySelector(".hero-logo");
    if ("IntersectionObserver" in window && heroSection && heroLogo && header) {
        // Kommen mehrere Meldungen auf einmal, zählt die letzte
        new IntersectionObserver((entries) => {
            header.classList.toggle("has-logo", !entries.at(-1).isIntersecting);
        }, { rootMargin: "-40px 0px 0px 0px" }).observe(heroLogo);
        new IntersectionObserver((entries) => {
            heroSection.classList.toggle("is-offscreen", !entries.at(-1).isIntersecting);
        }).observe(heroSection);
    } else if (header) {
        header.classList.add("has-logo");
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
    const photos = document.querySelectorAll(".experience-stage, .experience-photo, .year-panels");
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
