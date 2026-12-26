/* =====================================================
   NAVIGATION: MOBILES MENÜ & MARKIERUNG DES AKTUELLEN ABSCHNITTS
===================================================== */

import { MOBILE_NAV_MAX_WIDTH } from "./config.js";
import { closeOverlay, openOverlay } from "./overlays.js";
import { state } from "./state.js";

function jumpToSection(href, target) {
    if (history.pushState) {
        history.pushState(null, "", href);
    } else {
        window.location.hash = href;
    }
    target.scrollIntoView({
        behavior: state.reduceMotion ? "auto" : "smooth",
        block: "start"
    });
    if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: true });
}

export function initMobileMenu() {
    const menuButton = document.getElementById("menuButton");
    const mobileMenu = document.getElementById("mobileMenu");
    const background = document.getElementById("mobileMenuBackground");
    if (!menuButton || !mobileMenu) return;

    const menu = {
        element: mobileMenu,
        toggleButton: menuButton, // bleibt im Header bedienbar und gehört zur Fokusfalle
        keepHeader: true,
        onOpen() {
            menuButton.setAttribute("aria-expanded", "true");
            menuButton.setAttribute("aria-label", "Menü schließen");
            const firstLink = mobileMenu.querySelector(".mobile-menu-panel a");
            if (firstLink) firstLink.focus();
        },
        onClose(restoreFocus) {
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.setAttribute("aria-label", "Menü öffnen");
            if (restoreFocus && window.innerWidth <= MOBILE_NAV_MAX_WIDTH) {
                menuButton.focus();
            }
        }
    };
    const isOpen = () => state.openOverlay === menu;

    menuButton.addEventListener("click", () => {
        if (isOpen()) closeOverlay(true);
        else openOverlay(menu, menuButton);
    });

    if (background) {
        background.addEventListener("click", () => closeOverlay(true));
    }

    mobileMenu.querySelectorAll(".mobile-menu-panel a").forEach((link) => {
        link.addEventListener("click", (event) => {
            const href = link.getAttribute("href") || "";
            const target = href.startsWith("#") ? document.querySelector(href) : null;
            closeOverlay(false);
            if (target) {
                event.preventDefault();
                jumpToSection(href, target);
            }
        });
    });

    window.addEventListener(
        "resize",
        () => {
            if (window.innerWidth > MOBILE_NAV_MAX_WIDTH && isOpen()) closeOverlay(false);
        },
        { passive: true }
    );
}

export function initActiveNav() {
    if (!("IntersectionObserver" in window)) return;

    // Abschnitte mit Navigationslink, in Dokumentreihenfolge
    const entries = Array.from(document.querySelectorAll('.desktop-nav a[href^="#"]'))
        .map((link) => ({ link, section: document.getElementById(link.getAttribute("href").slice(1)) }))
        .filter((entry) => entry.section)
        .sort((a, b) =>
            a.section.compareDocumentPosition(b.section) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
        );
    if (entries.length === 0) return;

    const visible = new Set();
    const place = document.getElementById("headerPlace");
    const mobileLinks = Array.from(document.querySelectorAll('.mobile-menu-panel a[href^="#"]'));

    function update() {
        // Der oberste sichtbare Abschnitt gilt als aktiv
        const active = entries.find((entry) => visible.has(entry.section));
        entries.forEach((entry) => {
            if (entry === active) entry.link.setAttribute("aria-current", "true");
            else entry.link.removeAttribute("aria-current");
        });

        // Handymenü: gleicher Bereich, ganz oben „Startseite“
        const current = active ? active.link.getAttribute("href") : "#top";
        mobileLinks.forEach((link) => {
            if (link.getAttribute("href") === current) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
        });
        if (place) {
            // Beim Ausblenden bleibt der Text stehen, damit er nicht vor dem Verblassen verschwindet
            if (active) place.textContent = active.link.textContent;
            place.classList.toggle("is-visible", Boolean(active));
        }
    }

    const observer = new IntersectionObserver(
        (changes) => {
            changes.forEach((change) => {
                if (change.isIntersecting) visible.add(change.target);
                else visible.delete(change.target);
            });
            update();
        },
        { rootMargin: "-35% 0px -55% 0px" }
    );
    entries.forEach((entry) => observer.observe(entry.section));
}
