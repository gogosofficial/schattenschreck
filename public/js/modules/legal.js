/* =====================================================
   IMPRESSUM & DATENSCHUTZ (DIALOGE)
===================================================== */

import { createDialog, openOverlay } from "./overlays.js";
import { docEl } from "./state.js";

const dialogs = {};

export function openLegalDialog(name, triggerElement) {
    const dialog = dialogs[name];
    if (!dialog) return;
    openOverlay(dialog, triggerElement);
    dialog.element.querySelector(".modal-content").scrollTop = 0;
}

function setupDialog(name, closeButtonId) {
    const element = document.getElementById(`${name}Modal`);
    const closeButton = document.getElementById(closeButtonId);
    const button = document.getElementById(`${name}Button`);
    if (!element || !closeButton || !button) {
        docEl.classList.add("modal-failed");
        return;
    }

    dialogs[name] = createDialog(element, closeButton);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", element.id);
    button.addEventListener("click", (event) => {
        event.preventDefault();
        openLegalDialog(name, button);
    });

    if (window.location.hash === `#${element.id}`) openLegalDialog(name, button);
}

export function initLegalDialogs() {
    setupDialog("impressum", "modalClose");
    setupDialog("datenschutz", "datenschutzClose");
}
