/* =====================================================
   GROSSE ANSICHT DER GALERIE
   Alle Bilder liegen nebeneinander auf einer Bahn, gewischt wird mit dem normalen Scrollen des Handys.
   Dazu Pfeiltasten und Knöpfe; Escape und Tab übernimmt overlays.js.
   Ohne JavaScript öffnen die Vorschaubilder einfach die Bilddatei.
===================================================== */

import { GALLERY, GALLERY_ORDER, GALLERY_PATH } from "./config.js";
import { closeOverlay, createDialog, openOverlay } from "./overlays.js";
import { state } from "./state.js";
import { canReceiveFocus } from "./utils.js";

// Neuestes Jahr zuerst: [{ id: "2026-1", year, number, count, alt }, …]
const images = Object.keys(GALLERY)
    .sort((a, b) => b - a)
    .flatMap((year) => GALLERY_ORDER[year].map((nr, i) => ({ id: `${year}-${nr}`, year, number: i + 1, count: GALLERY[year].length, alt: GALLERY[year][nr - 1] })));

export function initGallery() {
    const modal = document.getElementById("galleryModal");
    const triggers = document.querySelectorAll("[data-bild]");
    if (!modal || !triggers.length) return;

    const track = document.getElementById("galleryTrack");
    track.tabIndex = 0;
    track.setAttribute("role", "group");
    track.setAttribute("aria-label", "Bilder");
    const counter = document.getElementById("galleryCounter");
    const prev = document.getElementById("galleryPrev");
    const next = document.getElementById("galleryNext");
    const dialog = createDialog(modal, document.getElementById("galleryClose"));
    let index = 0;

    // „Zurück“ am Handy schließt das Bild statt die Seite zu verlassen: Beim Öffnen kommt ein Eintrag in den Verlauf
    let inHistory = false;
    let goingBack = false; // selbst ausgelöst, das popstate dazu kommt erst etwas später
    function pushEntry() {
        // Ohne Anker, sonst springt der Browser beim Zurückgehen wieder an den Anfang des Jahres
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
        window.history.pushState({ bild: true }, "");
        inHistory = true;
    }
    window.addEventListener("popstate", () => {
        if (goingBack) {
            goingBack = false;
            if (state.openOverlay === dialog) pushEntry();
            return;
        }
        if (!inHistory) return;
        inHistory = false;
        if (state.openOverlay === dialog) closeOverlay(true);
    });
    dialog.onClose = (restoreFocus) => {
        if (inHistory) {
            inHistory = false;
            goingBack = true;
            window.history.back();
        }
        if (restoreFocus && canReceiveFocus(dialog.lastTrigger)) dialog.lastTrigger.focus({ preventScroll: true });
    };

    const frames = images.map((image) => {
        const figure = document.createElement("figure");
        const img = document.createElement("img");
        img.alt = image.alt;
        img.width = 600;
        img.height = 800;
        img.decoding = "async";
        img.draggable = false;
        const caption = document.createElement("figcaption");
        caption.textContent = "";
        figure.append(img, caption);
        img.addEventListener("error", () => { if (img.getAttribute("src")) caption.textContent = "Das Bild lässt sich gerade nicht laden."; });
        img.addEventListener("load", () => { caption.textContent = ""; });
        track.appendChild(figure);
        return { figure, img };
    });

    function load(i) {
        const frame = frames[i];
        if (frame && !frame.img.getAttribute("src")) frame.img.src = `${GALLERY_PATH}${images[i].id}.webp`;
    }

    function update(i) {
        index = i;
        [i, i + 1, i - 1].forEach(load);
        const { year, number, count } = images[i];
        const text = `${year}, Bild ${number} von ${count}`;
        if (counter.textContent !== text) counter.textContent = text;
        prev.disabled = i === 0;
        next.disabled = i === images.length - 1;
        frames.forEach(({ figure }, k) => figure.toggleAttribute("inert", k !== i));
    }

    function show(i, smooth) {
        const target = Math.max(0, Math.min(images.length - 1, i));
        const focused = document.activeElement;
        update(target);
        // Ein abgeschalteter Knopf verliert den Fokus: dann ist der andere dran
        if (focused === prev && prev.disabled) next.focus();
        if (focused === next && next.disabled) prev.focus();
        track.scrollTo({ left: target * track.clientWidth, behavior: smooth && !state.reduceMotion ? "smooth" : "instant" });
    }

    let scrollTimer = 0;
    track.addEventListener("scroll", () => {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
            if (state.openOverlay !== dialog || !track.clientWidth) return;
            const i = Math.round(track.scrollLeft / track.clientWidth);
            if (i !== index && images[i]) update(i);
        }, 90);
    }, { passive: true });
    window.addEventListener("resize", () => { if (state.openOverlay === dialog) show(index, false); }, { passive: true });

    prev.addEventListener("click", () => { show(index - 1, true); });
    next.addEventListener("click", () => { show(index + 1, true); });
    document.addEventListener("keydown", (event) => {
        if (state.openOverlay !== dialog || event.altKey || event.ctrlKey || event.metaKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        show(index + (event.key === "ArrowRight" ? 1 : -1), true);
    });

    triggers.forEach((trigger) => {
        trigger.setAttribute("aria-haspopup", "dialog");
        trigger.addEventListener("click", (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return; // In neuem Tab öffnen bleibt möglich
            event.preventDefault();
            openOverlay(dialog, trigger);
            if (!goingBack) pushEntry();
            show(images.findIndex((image) => image.id === trigger.dataset.bild), false);
        });
    });
}
