/* Läuft synchron im <head> vor dem ersten Paint: misst die Fensterhöhe und entscheidet, ob das Tor gezeigt wird.
   Bewusst kein Modul (Module laufen erst nach dem Parsen) und in ES5-Syntax.

   Tor:       neues Öffnen der Startseite; Aktualisieren (immer, auch mit Anker oder Merker)
   Kein Tor:  Rückkehr von einer Unterseite, Zurück/Vor, Link zu einem Bereich (/#newsletter),
              prefers-reduced-motion */
(function () {
    var docEl = document.documentElement;

    // Alte Links auf die früheren Dialoge führen zu den eigenen Seiten
    var LEGAL_PAGES = { "#impressumModal": "/impressum", "#datenschutzModal": "/datenschutz" };
    function redirectOldLegalLinks() {
        var target = LEGAL_PAGES[window.location.hash];
        if (target) window.location.replace(target);
        return Boolean(target);
    }
    window.addEventListener("hashchange", redirectOldLegalLinks);
    if (redirectOldLegalLinks()) return;

    /* Feste Fensterhöhe für Hero, Tor und Galerie (--stable-h und die Klassen is-h800 bis is-quer).
       Am Handy klappt die Adressleiste beim Scrollen ein und aus. In Chrome auf dem iPhone ändern sich dabei
       vh, svh und dvh. Neu gemessen wird darum nur, wenn sich die Breite ändert (Drehen, Fenster am PC),
       mit der Maus am PC auch bei neuer Höhe. */
    var stableWidth = 0;
    function measureHeight() {
        var height = Math.min(window.innerHeight, docEl.clientHeight || window.innerHeight);
        if (!height) return; // Noch unsichtbarer Tab: bis zur ersten echten Größe gilt 100svh aus base.css
        stableWidth = docEl.clientWidth;
        docEl.style.setProperty("--stable-h", height + "px");
        var classes = {
            "is-h800": height <= 800,
            "is-h700": height <= 700,
            "is-h560": height <= 560,
            "is-quer": height <= 500 && window.innerWidth >= height
        };
        for (var name in classes) docEl.classList[classes[name] ? "add" : "remove"](name);
    }
    measureHeight();
    var settleTimer = 0;
    window.addEventListener("resize", function () {
        var mouse = Boolean(window.matchMedia) && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        if (docEl.clientWidth !== stableWidth) {
            measureHeight();
            // Beim Drehen melden manche Handys die neue Höhe erst nach der neuen Breite
            window.clearTimeout(settleTimer);
            settleTimer = window.setTimeout(measureHeight, 350);
        } else if (mouse) {
            measureHeight();
        }
    });

    // Merker aus js/unterseite.js: einmal lesen, sofort löschen
    function takeSubpageMarker() {
        try {
            var found = window.sessionStorage.getItem("schattenschreck_von_unterseite") === "1";
            window.sessionStorage.removeItem("schattenschreck_von_unterseite");
            return found;
        } catch (_) {
            return false;
        }
    }

    function navigationType() {
        var perf = window.performance || {};
        var entry = perf.getEntriesByType ? perf.getEntriesByType("navigation")[0] : null;
        if (entry) return entry.type;
        // Ältere Safari-Versionen: 0 = neu, 1 = aktualisiert, 2 = zurück/vor
        return ["navigate", "reload", "back_forward"][perf.navigation ? perf.navigation.type : 0];
    }

    try {
        docEl.classList.add("js-enabled");

        // Beim Laden sofort an der richtigen Stelle stehen (Anker, Zurück-Taste) statt dorthin zu gleiten
        docEl.classList.add("is-loading");
        window.addEventListener("load", function () {
            window.setTimeout(function () { docEl.classList.remove("is-loading"); }, 300);
        });

        var fromSubpage = takeSubpageMarker();
        // Zurück aus dem Browser-Cache: Die Seite steht noch, wie sie war. Nur der Merker muss weg
        window.addEventListener("pageshow", function (event) {
            if (event.persisted) takeSubpageMarker();
        });

        var type = navigationType();
        var reduceMotion = Boolean(window.matchMedia) && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var hasHash = window.location.hash.length > 1;
        var isReload = type === "reload";

        if (!reduceMotion && (isReload || (type !== "back_forward" && !fromSubpage && !hasHash))) {
            docEl.classList.add("intro-pending");

            // Hinter dem Tor liegt immer der Seitenanfang: alte Scrollposition und Anker nicht wiederherstellen
            if (window.history.scrollRestoration) {
                window.history.scrollRestoration = "manual";
                window.addEventListener("load", function () {
                    window.setTimeout(function () {
                        window.history.scrollRestoration = "auto"; // Für „Zurück“ von einer Unterseite
                    }, 0);
                });
            }
            if (hasHash) {
                window.history.replaceState(null, "", window.location.pathname + window.location.search);
            }

            // Bilder des Tors sofort laden, damit es gleich vollständig dasteht
            ["hintergrund", "nebel-hinten", "zaun", "fluegel", "pfosten", "nebel-vorne"].forEach(function (name) {
                var link = document.createElement("link");
                link.rel = "preload";
                link.as = "image";
                if (name.indexOf("nebel") !== 0) link.fetchPriority = "high"; // Bei langsamem Netz zuerst das Tor, dann der Nebel
                link.href = "/images/tor/" + name + ".webp";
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
