/* =====================================================
   COOKIE-CONSENT & GOOGLE TAG MANAGER (ECHTES OPT-IN)
===================================================== */

import { CONSENT_KEY, CONSENT_KEY_V1, CONSENT_MONTHS, GTM_ID } from "./config.js";
import { closeOverlay } from "./overlays.js";
import { cookieBanner, docEl, isBackgroundInert, state } from "./state.js";
import { canReceiveFocus } from "./utils.js";

let gtmLoaded = false;
let memoryChoice = null; // Fallback, falls localStorage blockiert ist
let cookieBannerTimer = null;
let lastCookieTrigger = null;

function parseConsent(raw) {
    try {
        const { choice, time } = JSON.parse(raw);
        const valid = (choice === "granted" || choice === "denied") && Number.isFinite(time);
        return valid ? { choice, time } : null;
    } catch (_) {
        return null;
    }
}

function isExpired(time) {
    const expires = new Date(time);
    expires.setMonth(expires.getMonth() + CONSENT_MONTHS);
    // Zeitstempel in der Zukunft (verstellte Uhr) gelten ebenfalls als ungültig
    return !(Date.now() < expires.getTime()) || time > Date.now() + 24 * 60 * 60 * 1000;
}

// Gültige Entscheidung ("granted" / "denied") oder null, wenn (wieder) gefragt werden muss
function readStoredConsent() {
    try {
        const stored = parseConsent(window.localStorage.getItem(CONSENT_KEY));
        return stored && !isExpired(stored.time) ? stored.choice : null;
    } catch (_) {
        return memoryChoice;
    }
}

function storeConsent(choice) {
    memoryChoice = choice;
    try {
        window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, time: Date.now() }));
    } catch (_) {
        /* Speicher blockiert: Entscheidung gilt nur für diesen Seitenaufruf */
    }
}

// Beim Laden: alten v1-Wert übernehmen (12 Monate zählen ab jetzt) und Abgelaufenes entfernen
function prepareStoredConsent() {
    try {
        const old = window.localStorage.getItem(CONSENT_KEY_V1);
        const hasCurrent = window.localStorage.getItem(CONSENT_KEY) !== null;
        if (!hasCurrent && (old === "granted" || old === "denied")) storeConsent(old);
        if (old !== null) window.localStorage.removeItem(CONSENT_KEY_V1);

        if (window.localStorage.getItem(CONSENT_KEY) !== null && readStoredConsent() === null) {
            window.localStorage.removeItem(CONSENT_KEY);
            deleteAnalyticsCookies();
        }
    } catch (_) {
        /* Speicher blockiert: nichts zu übernehmen */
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

// Löscht _ga, _ga_* usw. und schaltet laufendes Google Analytics ab. Sonst schickt es beim Neuladen
// noch einen Messaufruf. Die Mess-ID steckt im Cookie-Namen: _ga_ABC → G-ABC.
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
        if (name.startsWith("_ga_")) window["ga-disable-G-" + name.slice(4)] = true;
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
    // Beim Durchtippen mit der Tastatur scrollt der Browser das Ziel so über den Banner statt dahinter
    docEl.style.setProperty("--banner-h", `${cookieBanner.offsetHeight + 12}px`);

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
    docEl.style.removeProperty("--banner-h");
    const instant = state.reduceMotion;
    cookieBannerTimer = window.setTimeout(
        () => {
            cookieBanner.hidden = true;
            cookieBannerTimer = null;
        },
        instant ? 0 : 320
    );
}

// Banner erst nach dem Intro und nach dem ersten Scrollen, Tippen oder Tastendruck, spätestens nach 8 Sekunden.
// So stehen Datum und Ort zuerst frei da. Geladen wird bis zur Entscheidung nichts.
function askWhenReady() {
    const signals = ["scroll", "pointerdown", "keydown"];
    let timer = null;

    function ask() {
        window.clearTimeout(timer);
        signals.forEach((name) => window.removeEventListener(name, ask));
        window.setTimeout(() => {
            if (readStoredConsent() === null) showCookieBanner(false);
        }, 500);
    }

    function wait() {
        timer = window.setTimeout(ask, 8000);
        // Der Sprung zu /#umzug löst selbst ein Scrollen aus: erst danach hinhören
        window.setTimeout(() => signals.forEach((name) => window.addEventListener(name, ask, { passive: true })), 700);
    }

    if (!isIntroBlocking()) {
        wait();
        return;
    }
    const observer = new MutationObserver(() => {
        if (isIntroBlocking()) return;
        observer.disconnect();
        wait();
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

// askOnLoad: false = Banner nicht von selbst zeigen, nur über „Cookie-Einstellungen“
export function initCookieConsent({ askOnLoad = true } = {}) {
    prepareStoredConsent();
    const stored = readStoredConsent();

    if (stored === "granted") {
        loadGoogleTagManager();
    } else {
        deleteAnalyticsCookies(); // falls beim Widerruf doch etwas übrig blieb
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

    const settingsButton = document.getElementById("cookieSettingsButton");
    if (settingsButton) {
        settingsButton.setAttribute("aria-controls", "cookieBanner");
        settingsButton.addEventListener("click", () => openCookieSettings(settingsButton));
    }
    document.querySelectorAll("[data-cookie-settings]").forEach((btn) => {
        btn.addEventListener("click", () => openCookieSettings(settingsButton || btn));
    });

    if (askOnLoad && stored === null) {
        askWhenReady();
    }
}
