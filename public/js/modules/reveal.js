/* =====================================================
   SCROLL-ZUSTÄNDE, SELEKTIVES REVEAL & BFCACHE-SCHUTZ
===================================================== */

import { abortIntro } from "./intro.js";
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

    // Selektives Reveal: Bereits sichtbare oder oberhalb liegende Elemente werden NIEMALS ausgeblendet
    const revealElements = Array.from(document.querySelectorAll(".reveal"));
    let revealObserver = null;

    function revealAllImmediately() {
        if (revealObserver) {
            revealObserver.disconnect();
            revealObserver = null;
        }
        revealElements.forEach((el) => {
            el.classList.remove("reveal-pending", "reveal-animate");
        });
    }

    function setupSelectiveReveals() {
        if (state.reduceMotion || !("IntersectionObserver" in window)) {
            revealAllImmediately();
            return;
        }

        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 800;
        const belowFoldElements = [];

        revealElements.forEach((el) => {
            const rect = el.getBoundingClientRect();
            // Nur Elemente vorbereiten, die noch deutlich unterhalb des aktuellen Sichtbereichs liegen
            if (rect.top > viewportHeight * 0.96) {
                el.classList.add("reveal-pending");
                belowFoldElements.push(el);
            } else {
                el.classList.remove("reveal-pending", "reveal-animate");
            }
        });

        if (belowFoldElements.length === 0) return;

        window.requestAnimationFrame(() => {
            belowFoldElements.forEach((el) => {
                if (el.classList.contains("reveal-pending")) {
                    el.classList.add("reveal-animate");
                }
            });
        });

        try {
            revealObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            const revealedEl = entry.target;
                            revealedEl.classList.remove("reveal-pending");
                            revealObserver.unobserve(revealedEl);
                            // Nach der Einblend-Animation Klassen entfernen, damit Hover-Transitions wieder greifen
                            window.setTimeout(() => {
                                revealedEl.classList.remove(
                                    "reveal-animate",
                                    "delay-1",
                                    "delay-2",
                                    "delay-3"
                                );
                            }, 900);
                        }
                    });
                },
                {
                    threshold: 0.08,
                    rootMargin: "0px 0px -20px 0px"
                }
            );

            belowFoldElements.forEach((el) => revealObserver.observe(el));
        } catch (_) {
            revealAllImmediately();
        }
    }

    setupSelectiveReveals();

    // Falls der Browser bei Reload/Zurücknavigation die Scrollposition erst bei pageshow anwendet:
    // Alle nun im Sichtfeld liegenden Elemente sofort ohne Animation sichtbar schalten.
    window.addEventListener("pageshow", (event) => {
        updateScrollState();

        const vh = window.innerHeight || document.documentElement.clientHeight || 800;
        revealElements.forEach((el) => {
            if (el.classList.contains("reveal-pending")) {
                const rect = el.getBoundingClientRect();
                if (rect.top <= vh * 0.98) {
                    el.classList.remove("reveal-pending", "reveal-animate");
                    if (revealObserver) {
                        revealObserver.unobserve(el);
                    }
                }
            }
        });

        if (event.persisted) {
            abortIntro();
            if (!state.openOverlay) {
                setBackgroundInert(false);
                setScrollLock(false);
            }
        }
    });

    motionQuery.addEventListener("change", (event) => {
        if (event.matches) {
            revealAllImmediately();
        }
    });
}
