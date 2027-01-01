/* =====================================================
   OVERLAYS (MENÜ, DIALOGE, GALERIE)
   Es ist immer höchstens ein Overlay offen. Dieses Modul kümmert sich um
   Hintergrund-Sperre, Escape, Fokusfalle und Fokus-Rückgabe.
===================================================== */

import { setBackgroundInert, setScrollLock, state } from "./state.js";
import { canReceiveFocus, getFocusableElements } from "./utils.js";

// Fokus setzen, sobald der Dialog wirklich sichtbar ist (visibility-Transition auf langsamen Geräten)
function focusWhenVisible(overlay, attemptsLeft = 20) {
    if (state.openOverlay !== overlay) return;
    overlay.closeButton.focus();
    if (document.activeElement !== overlay.closeButton && attemptsLeft > 0) {
        overlay.focusTimer = window.setTimeout(() => focusWhenVisible(overlay, attemptsLeft - 1), 30);
    }
}

export function openOverlay(overlay, triggerElement) {
    if (state.openOverlay === overlay) return;
    if (state.openOverlay) closeOverlay(false);

    overlay.lastTrigger = triggerElement || document.activeElement;
    state.openOverlay = overlay;

    overlay.element.classList.add("open");
    overlay.element.setAttribute("aria-hidden", "false");
    setBackgroundInert(true, { includeHeader: !overlay.keepHeader });
    setScrollLock(true);

    if (overlay.onOpen) {
        overlay.onOpen();
    } else {
        overlay.focusTimer = window.setTimeout(() => focusWhenVisible(overlay), 30);
    }
}

export function closeOverlay(restoreFocus = true) {
    const overlay = state.openOverlay;
    if (!overlay) return;

    state.openOverlay = null;
    window.clearTimeout(overlay.focusTimer);

    overlay.element.classList.remove("open");
    overlay.element.setAttribute("aria-hidden", "true");
    setBackgroundInert(false, { includeHeader: !overlay.keepHeader });
    setScrollLock(false);

    if (overlay.onClose) {
        overlay.onClose(restoreFocus);
    } else if (restoreFocus && canReceiveFocus(overlay.lastTrigger)) {
        overlay.lastTrigger.focus({ preventScroll: true });
    }
}

// Macht aus dem Lichtkasten einen Dialog mit Schließen-Knopf und Klick auf den Hintergrund
export function createDialog(element, closeButton) {
    element.setAttribute("role", "dialog");
    element.setAttribute("aria-modal", "true");
    element.setAttribute("aria-hidden", "true");

    closeButton.addEventListener("click", () => closeOverlay(true));
    element.addEventListener("click", (event) => {
        if (event.target === element) closeOverlay(true);
    });

    // Erst nach dem ersten Paint animieren, sonst blitzt der Dialog beim Laden auf
    window.requestAnimationFrame(() => {
        element.classList.add("transitions-ready");
    });

    return { element, closeButton };
}

function trapFocus(event, focusables) {
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        // Der Menüknopf steht im fest stehenden Kopf: ohne Scrollen, sonst springt die Seite
        first.focus({ preventScroll: first.hasAttribute("aria-expanded") });
    }
}

export function initOverlays() {
    document.addEventListener("keydown", (event) => {
        const overlay = state.openOverlay;
        if (!overlay) return;

        if (event.key === "Escape") {
            event.preventDefault();
            closeOverlay(true);
        } else if (event.key === "Tab") {
            const inside = getFocusableElements(overlay.element);
            trapFocus(event, overlay.toggleButton ? [overlay.toggleButton, ...inside] : inside);
        }
    });
}
