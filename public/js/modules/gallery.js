/* =====================================================
   GALERIE (BILDERWAND AUF DER SEITE, OVERLAY, SWIPE, PRELOAD)
   Bilder und Jahre des Overlays stehen in config.js, die Bilder auf der Seite in index.html.
===================================================== */

import { GALLERY_PATH, GALLERY_SOURCE } from "./config.js";
import { createDialog, openOverlay } from "./overlays.js";
import { docEl, state } from "./state.js";

// { "2026": { label, note, images: [{ url, alt }] }, … }
const GALLERY_DATA = {};
Object.keys(GALLERY_SOURCE).forEach((year) => {
    const { label, note, images } = GALLERY_SOURCE[year];
    GALLERY_DATA[year] = {
        label,
        note,
        images: images.map((alt, i) => ({ url: `${GALLERY_PATH}${year}-${i + 1}.webp`, alt }))
    };
});

// Jahre absteigend (neuestes zuerst); nur Jahre mit mindestens einem Bild
const galleryYears = Object.keys(GALLERY_DATA)
    .filter((year) => GALLERY_DATA[year].images.length > 0)
    .sort((a, b) => Number(b) - Number(a));

/* ---- Preload-Helfer ---- */

const preloadCache = new Map();
const yearPreloadStarted = {};

function canPreload() {
    // Datensparmodus respektieren
    const conn = navigator.connection;
    return !(conn && conn.saveData);
}

function preloadImage(url) {
    if (!url || preloadCache.has(url)) return;
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    preloadCache.set(url, img);
}

// Lädt die weiteren Bilder eines Jahres sukzessive im Hintergrund,
// sobald die Galerie geöffnet oder das Jahr ausgewählt wird.
function preloadGalleryYear(year) {
    if (yearPreloadStarted[year] || !canPreload()) return;
    yearPreloadStarted[year] = true;

    const urls = GALLERY_DATA[year].images.map((image) => image.url);
    let i = 0;

    function loadNext() {
        if (i >= urls.length) return;
        preloadImage(urls[i++]);
        window.setTimeout(loadNext, 180);
    }
    loadNext();
}

// Beim Seitenstart nur das erste Bild des neuesten Jahres laden,
// alles weitere erst beim Öffnen der Galerie bzw. Jahreswechsel.
function scheduleInitialPreload() {
    const start = () => {
        if (canPreload()) preloadImage(GALLERY_DATA[galleryYears[0]].images[0].url);
    };
    if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(start, { timeout: 4000 });
    } else {
        window.setTimeout(start, 1500);
    }
}

/* ---- Bilderwand auf der Seite: Jahre springen an ihre Stelle, Pfeile blättern weiter ---- */

function initWall() {
    const wall = document.getElementById("shots");
    const tabs = Array.from(document.querySelectorAll("#yearTabs .year-tab"));
    const prev = document.getElementById("shotsPrev");
    const next = document.getElementById("shotsNext");
    if (!wall || tabs.length === 0) return;

    const starts = tabs.map((tab) => document.getElementById(`bilder-${tab.dataset.year}`));
    const behavior = () => (state.reduceMotion ? "auto" : "smooth");
    let chosen = null; // Gewähltes Jahr, bis jemand selbst wischt (die letzten Jahre stehen am PC zusammen im Bild)
    let ticking = false;

    function mark(active) {
        tabs.forEach((tab) => tab.setAttribute("aria-pressed", tab === active ? "true" : "false"));
    }

    function update() {
        ticking = false;
        const end = wall.scrollWidth - wall.clientWidth;
        const left = wall.scrollLeft;
        if (prev) prev.disabled = left < 2;
        if (next) next.disabled = left > end - 2;
        const passed = starts.filter((el) => el.offsetLeft <= left + el.offsetWidth * 0.6).length;
        mark(chosen || tabs[left > end - 2 && end > 0 ? tabs.length - 1 : Math.max(0, passed - 1)]);
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => {
            chosen = tab;
            wall.scrollTo({ left: starts[index].offsetLeft, behavior: behavior() });
            mark(tab);
        });
    });

    [[prev, -1], [next, 1]].forEach(([button, direction]) => {
        if (!button) return;
        button.addEventListener("click", () => {
            chosen = null;
            wall.scrollBy({ left: direction * wall.clientWidth * 0.7, behavior: behavior() });
        });
    });

    ["pointerdown", "wheel", "keydown"].forEach((type) => {
        wall.addEventListener(type, () => {
            chosen = null;
        }, { passive: true });
    });

    wall.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
}

/* ---- Overlay ---- */

export function initGallery() {
    initWall();

    const modal = document.getElementById("galleryModal");
    const closeButton = document.getElementById("galleryClose");
    const tabsEl = document.getElementById("galleryTabs");
    const noteEl = document.getElementById("galleryNote");
    const noteTextEl = document.getElementById("galleryNoteText");
    const stageEl = document.getElementById("galleryStage");
    const imageEl = document.getElementById("galleryImage");
    const prevButton = document.getElementById("galleryPrev");
    const nextButton = document.getElementById("galleryNext");
    const counterNumEl = document.getElementById("galleryCounterNum");
    const counterYearEl = document.getElementById("galleryCounterYear");
    const downloadEl = document.getElementById("galleryDownload");

    if (!modal || !closeButton || !imageEl || !stageEl || galleryYears.length === 0) {
        docEl.classList.add("modal-failed");
        return;
    }

    const dialog = createDialog(modal, closeButton);
    let currentYear = galleryYears[0];
    let currentIndex = 0;

    function renderTabs() {
        if (!tabsEl) return;
        tabsEl.textContent = "";

        galleryYears.forEach((year) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "year-tab gallery-tab";
            btn.dataset.year = year;
            btn.setAttribute("role", "tab");
            btn.setAttribute("aria-selected", "false");
            btn.textContent = GALLERY_DATA[year].label || year;
            btn.addEventListener("click", () => selectYear(year, 0));
            tabsEl.appendChild(btn);
        });
    }

    function updateTabs() {
        if (!tabsEl) return;
        tabsEl.querySelectorAll(".gallery-tab").forEach((btn) => {
            const active = btn.dataset.year === currentYear;
            btn.setAttribute("aria-selected", active ? "true" : "false");
        });
    }

    function loadImage(url) {
        if (imageEl.getAttribute("src") === url && imageEl.complete && imageEl.naturalWidth > 0) {
            // Dasselbe Bild ist bereits geladen → direkt sichtbar lassen (kein schwarzes Bild)
            imageEl.classList.remove("img-broken");
            imageEl.classList.add("is-loaded");
            stageEl.classList.remove("stage-busy");
            return;
        }

        imageEl.classList.remove("img-broken", "is-loaded");
        stageEl.classList.add("stage-busy");
        imageEl.onload = () => {
            // Der Rahmen übernimmt das Seitenverhältnis des Bildes, so gibt es keine schwarzen Balken
            stageEl.style.setProperty("--ratio", String(imageEl.naturalWidth / imageEl.naturalHeight));
            window.requestAnimationFrame(() =>
                window.requestAnimationFrame(() => {
                    imageEl.classList.add("is-loaded");
                    stageEl.classList.remove("stage-busy");
                })
            );
        };
        imageEl.onerror = () => {
            imageEl.classList.add("img-broken");
            stageEl.classList.remove("stage-busy");
        };
        imageEl.src = url;
    }

    function showImage(index) {
        const { images } = GALLERY_DATA[currentYear];
        const total = images.length;
        currentIndex = ((index % total) + total) % total;
        const { url, alt } = images[currentIndex];

        imageEl.alt = alt;
        loadImage(url);

        if (counterNumEl) counterNumEl.textContent = `${currentIndex + 1} / ${total}`;
        if (counterYearEl) counterYearEl.textContent = `Schattenschreck ${currentYear}`;
        if (downloadEl) downloadEl.setAttribute("href", url.replace(/\.webp$/, ".jpg"));

        // Nächstes Bild leise vorladen, damit das Durchschalten ohne Wartezeit klappt
        if (total > 1) preloadImage(images[(currentIndex + 1) % total].url);
    }

    function selectYear(year, index) {
        currentYear = galleryYears.includes(year) ? year : galleryYears[0];
        updateTabs();
        preloadGalleryYear(currentYear);

        const { note } = GALLERY_DATA[currentYear];
        if (noteEl && noteTextEl) {
            noteTextEl.textContent = note || "";
            noteEl.hidden = !note;
        }

        showImage(index || 0);
    }

    function step(direction) {
        if (state.openOverlay === dialog) showImage(currentIndex + direction);
    }

    renderTabs();

    // Öffnen über alle Trigger (Bilder auf der Seite)
    document.querySelectorAll("[data-gallery-open]").forEach((btn) => {
        btn.setAttribute("aria-haspopup", "dialog");
        btn.setAttribute("aria-controls", "galleryModal");
        btn.addEventListener("click", (event) => {
            event.preventDefault();
            selectYear(btn.dataset.galleryYear || galleryYears[0], Number(btn.dataset.galleryIndex) || 0);
            openOverlay(dialog, btn);
        });
    });

    if (prevButton) prevButton.addEventListener("click", () => step(-1));
    if (nextButton) nextButton.addEventListener("click", () => step(1));

    // Pfeiltasten (Escape und Tab übernimmt overlays.js)
    document.addEventListener("keydown", (event) => {
        if (state.openOverlay !== dialog) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
    });

    // Touch-Swipe links/rechts auf der Bildbühne
    let swipeStart = null;

    stageEl.addEventListener("touchstart", (event) => {
        const touch = event.touches[0];
        swipeStart = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    }, { passive: true });

    stageEl.addEventListener("touchend", (event) => {
        const touch = event.changedTouches && event.changedTouches[0];
        if (!swipeStart || !touch) return;
        const dx = touch.clientX - swipeStart.x;
        const dy = touch.clientY - swipeStart.y;
        swipeStart = null;

        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            step(dx < 0 ? 1 : -1);
        }
    }, { passive: true });

    stageEl.addEventListener("touchcancel", () => {
        swipeStart = null;
    }, { passive: true });

    if (document.readyState === "complete") {
        scheduleInitialPreload();
    } else {
        window.addEventListener("load", scheduleInitialPreload, { once: true });
    }
}
