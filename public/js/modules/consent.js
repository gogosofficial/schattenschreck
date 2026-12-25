/* =====================================================
   COOKIE-CONSENT & GOOGLE TAG MANAGER (ECHTES OPT-IN)
===================================================== */

import { CONSENT_KEY, GTM_ID } from "./config.js";
import { openLegalDialog } from "./legal.js";
import { closeOverlay } from "./overlays.js";
import { cookieBanner, docEl, isBackgroundInert, state } from "./state.js";
import { canReceiveFocus } from "./utils.js";

let gtmLoaded = false;
let memoryConsent = null; // Fallback, falls localStorage blockiert ist
let cookieBannerTimer = null;
let lastCookieTrigger = null;

function readStoredConsent() {
    try {
        const value = window.localStorage.getItem(CONSENT_KEY);
        return value === "granted" || value === "denied" ? value : null;
    } catch (_) {
        return memoryConsent;
    }
}

function storeConsent(value) {
    memoryConsent = value;
    try {
        window.localStorage.setItem(CONSENT_KEY, value);
    } catch (_) {
        /* Speicher blockiert: Entscheidung gilt nur für diesen Seitenaufruf */
    }
}

// Lädt den Google Tag Manager – ausschließlich nach aktiver Einwilligung, max. einmal pro Seitenaufruf
function loadGoogleTagManager() {
    if (gtmLoaded) return;
    gtmLoaded = true;

    (function (w, d, s, l, i) {
        w[l] = w[l] || [];
        w[l].push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
        var f = d.getElementsByTagName(s)[0],
            j = d.createElement(s),
            dl = l !== "dataLayer" ? "&l=" + l : "";
        j.async = true;
        j.src = "https://www.googletagmanager.com/gtm.js?id=" + i + dl;
        f.parentNode.insertBefore(j, f);
    })(window, document, "script", "dataLayer", GTM_ID);
}

function deleteAnalyticsCookies() {
    const host = window.location.hostname;
    const parts = host.split(".");
    const domains = [null, host, "." + host];
    for (let i = 1; i < parts.length - 1; i++) {
        domains.push("." + parts.slice(i).join("."));
    }

    document.cookie.split(";").forEach((cookie) => {
        const name = cookie.split("=")[0].trim();
        if (!/^(_ga|_gid|_gat)/.test(name)) return;
        domains.forEach((domain) => {
            document.cookie =
                name +
                "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/" +
                (domain ? "; domain=" + domain : "");
        });
    });
}

function isIntroBlocking() {
    return docEl.classList.contains("intro-pending") || document.body.classList.contains("intro-active");
}

function showCookieBanner(moveFocus) {
    if (!cookieBanner) return;
    if (cookieBannerTimer) {
        window.clearTimeout(cookieBannerTimer);
        cookieBannerTimer = null;
    }

    // Läuft gerade ein Overlay, bleibt der Banner darunter inaktiv
    if (isBackgroundInert()) {
        cookieBanner.setAttribute("inert", "");
        cookieBanner.setAttribute("aria-hidden", "true");
    }

    cookieBanner.hidden = false;
    void cookieBanner.offsetWidth; // Reflow, damit die Einblend-Transition greift
    cookieBanner.classList.add("is-visible");

    if (moveFocus) {
        const firstButton = document.getElementById("cookieDeny");
        if (firstButton) {
            firstButton.focus({ preventScroll: true });
        }
    }
}

function hideCookieBanner() {
    if (!cookieBanner || cookieBanner.hidden) return;

    if (cookieBanner.contains(document.activeElement)) {
        if (canReceiveFocus(lastCookieTrigger)) {
            lastCookieTrigger.focus({ preventScroll: true });
        } else if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
        }
    }

    cookieBanner.classList.remove("is-visible");
    const instant = state.reduceMotion;
    cookieBannerTimer = window.setTimeout(
        () => {
            cookieBanner.hidden = true;
            cookieBannerTimer = null;
        },
        instant ? 0 : 320
    );
}

// Banner erst einblenden, wenn das Cinematic Intro beendet/übersprungen ist
function showCookieBannerAfterIntro() {
    if (!isIntroBlocking()) {
        showCookieBanner(false);
        return;
    }

    const observer = new MutationObserver(() => {
        if (isIntroBlocking()) return;
        observer.disconnect();
        window.setTimeout(() => {
            if (readStoredConsent() === null) {
                showCookieBanner(false);
            }
        }, 600);
    });
    observer.observe(docEl, { attributes: true, attributeFilter: ["class"] });
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
}

function applyConsent(choice) {
    const previous = readStoredConsent();
    storeConsent(choice);

    if (choice === "granted") {
        loadGoogleTagManager();
        hideCookieBanner();
        return;
    }

    // Widerruf einer früheren Zustimmung bzw. bereits geladener GTM: Cookies löschen, sauber neu laden
    if (previous === "granted" || gtmLoaded) {
        deleteAnalyticsCookies();
        try {
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } catch (_) {
            /* ignorieren */
        }
        window.location.reload();
        return;
    }

    hideCookieBanner();
}

function openCookieSettings(triggerElement) {
    closeOverlay(false);
    lastCookieTrigger = triggerElement || null;
    showCookieBanner(true);
}

export function initCookieConsent() {
    const stored = readStoredConsent();

    if (stored === "granted") {
        loadGoogleTagManager();
    }

    if (!cookieBanner) return;

    const acceptButton = document.getElementById("cookieAccept");
    const denyButton = document.getElementById("cookieDeny");

    if (acceptButton) {
        acceptButton.addEventListener("click", () => applyConsent("granted"));
    }
    if (denyButton) {
        denyButton.addEventListener("click", () => applyConsent("denied"));
    }

    // Links im Banner öffnen die Modals über dem Banner, ohne eine Entscheidung auszulösen
    cookieBanner.querySelectorAll("[data-cookie-open]").forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            openLegalDialog(link.dataset.cookieOpen, link);
        });
    });

    const settingsButton = document.getElementById("cookieSettingsButton");
    if (settingsButton) {
        settingsButton.setAttribute("aria-controls", "cookieBanner");
        settingsButton.addEventListener("click", () => openCookieSettings(settingsButton));
    }
    document.querySelectorAll("[data-cookie-settings]").forEach((btn) => {
        btn.addEventListener("click", () => openCookieSettings(settingsButton || btn));
    });

    if (stored === null) {
        showCookieBannerAfterIntro();
    }
}
