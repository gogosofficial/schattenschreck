/* =====================================================
   MENÜ AM HANDY
===================================================== */

import { MOBILE_NAV_MAX_WIDTH } from "./config.js";
import { closeOverlay, openOverlay } from "./overlays.js";
import { state } from "./state.js";

export function initMobileMenu() {
    const menuButton = document.getElementById("menuButton");
    const mobileMenu = document.getElementById("mobileMenu");
    if (!menuButton || !mobileMenu) return;

    const menu = {
        element: mobileMenu,
        toggleButton: menuButton, // bleibt im Kopf bedienbar und gehört zur Fokusfalle
        keepHeader: true,
        onOpen() {
            menuButton.setAttribute("aria-expanded", "true");
            menuButton.setAttribute("aria-label", "Menü schließen");
        },
        onClose(restoreFocus) {
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.setAttribute("aria-label", "Menü öffnen");
            if (restoreFocus) menuButton.focus({ preventScroll: true }); // Safari würde sonst nach oben springen
        }
    };
    const isOpen = () => state.openOverlay === menu;

    menuButton.addEventListener("click", () => {
        if (isOpen()) closeOverlay(true);
        else openOverlay(menu, menuButton);
    });

    // Erst freigeben, dann springen: Solange das Menü offen ist, lässt sich die Seite nicht scrollen
    mobileMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => closeOverlay(false));
    });
    const logo = document.querySelector(".kopf-logo");
    if (logo) logo.addEventListener("click", () => isOpen() && closeOverlay(false));

    window.addEventListener("resize", () => {
        if (window.innerWidth > MOBILE_NAV_MAX_WIDTH && isOpen()) closeOverlay(false);
    }, { passive: true });
    window.addEventListener("popstate", () => isOpen() && closeOverlay(false));
    // Zurück aus dem Browser-Cache: Das Menü soll nicht mehr offen stehen
    window.addEventListener("pageshow", (event) => event.persisted && isOpen() && closeOverlay(false));
}
