/* Läuft synchron im <head> vor dem ersten Paint: entscheidet, ob das Intro gezeigt wird.
   Bewusst kein Modul (Module laufen erst nach dem Parsen) und in ES5-Syntax. */
(function () {
    var docEl = document.documentElement;

    // Alte Links auf die früheren Dialoge führen zu den eigenen Seiten
    var LEGAL_PAGES = { "#impressumModal": "/impressum", "#datenschutzModal": "/datenschutz" };
    function redirectOldLegalLinks() {
        var target = LEGAL_PAGES[window.location.hash];
        if (target) window.location.replace(target);
    }
    redirectOldLegalLinks();
    window.addEventListener("hashchange", redirectOldLegalLinks);

    try {
        docEl.classList.add("js-enabled");

        var SESSION_KEY = "schattenschreck_intro_seen_2027"; // Muss zu INTRO_CONFIG in js/modules/config.js passen
        var FORCE_DEV_INTRO = false;

        var reduceMotion = false;
        if (window.matchMedia) {
            reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        }

        var hasHash = Boolean(window.location.hash && window.location.hash !== "#");
        var navEntries = (window.performance && window.performance.getEntriesByType)
            ? window.performance.getEntriesByType("navigation")
            : [];
        var navType = (navEntries && navEntries[0]) ? navEntries[0].type : "";
        var isReloadOrBackForward = (navType === "reload" || navType === "back_forward");

        var hasSeenIntro = false;
        if (!FORCE_DEV_INTRO) {
            try {
                hasSeenIntro = window.sessionStorage.getItem(SESSION_KEY) === "1";
            } catch (_) {
                hasSeenIntro = false;
            }
        }

        if (!reduceMotion && !hasHash && !hasSeenIntro && !isReloadOrBackForward) {
            docEl.classList.add("intro-pending");

            // Bilder des Tors sofort laden, damit es gleich vollständig dasteht
            ["licht.webp", "nebel-1.webp", "nebel-2.webp", "torpfosten.svg", "fluegel-links.svg", "fluegel-rechts.svg"].forEach(function (file) {
                var link = document.createElement("link");
                link.rel = "preload";
                link.as = "image";
                link.href = "/images/tor/" + file;
                document.head.appendChild(link);
            });
        }
    } catch (_) {
        docEl.classList.remove("intro-pending");
    }

    // Notfall-Freigabe: Konnte main.js oder eins seiner Module nicht geladen werden (Netzfehler,
    // sehr alter Browser), zeigt die Seite nach dem Laden den Zustand ohne JavaScript.
    window.addEventListener("load", function () {
        if (window.__schattenschreckInitialized) return;
        docEl.classList.remove("intro-pending");
        docEl.classList.remove("js-enabled");
    });
})();
