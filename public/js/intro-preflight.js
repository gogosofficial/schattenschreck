/* Läuft synchron im <head> nach fenster.js: leitet alte Links weiter und entscheidet, ob das Tor gezeigt wird.
   Bewusst kein Modul (Module laufen erst nach dem Parsen) und in ES5-Syntax.

   Tor:       neues Öffnen der Startseite; Aktualisieren (immer, auch mit Anker oder Merker)
   Kein Tor:  Rückkehr von einer Unterseite, Zurück/Vor, Link zu einem Bereich (/#newsletter),
              prefers-reduced-motion */
(function () {
    var docEl = document.documentElement;

    // Alte Links auf frühere Bereiche und Dialoge führen zu den eigenen Seiten
    var OLD_LINKS = {
        "#besuch": "/besuch",
        "#eckdaten": "/besuch",
        "#faq": "/besuch",
        "#mitmachen": "/mitmachen",
        "#impressumModal": "/impressum",
        "#datenschutzModal": "/datenschutz"
    };
    function redirectOldLinks() {
        var target = OLD_LINKS[window.location.hash];
        if (target) window.location.replace(target);
        return Boolean(target);
    }
    window.addEventListener("hashchange", redirectOldLinks);
    if (redirectOldLinks()) return;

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

            // Das Tor erscheint erst, wenn seine Bilder da sind, und ist dann vom ersten Bild an in Bewegung.
            // Dauert das Laden zu lange, geht es ohne Tor direkt zur Seite. Der Nebel darf später kommen.
            var waiting = 3;
            var decided = false;
            var start = function () {
                if (decided || waiting > 0 || document.visibilityState === "hidden") return;
                decided = true;
                docEl.classList.add("tor-auf");
            };
            var loaded = function () { waiting -= 1; start(); };
            ["daemmerung", "fluegel-umriss", "pfosten-umriss", "zaun-umriss", "nebel-hinten", "nebel-grau"].forEach(function (name, i) {
                var image = new Image();
                if (i < 3) {
                    image.fetchPriority = "high";
                    image.onload = image.onerror = loaded;
                }
                image.src = "/images/tor/" + name + ".webp";
            });
            // Bis js/modules/intro.js geladen ist: Eingaben kommen nicht bei der Seite dahinter an, das Modul holt sie nach
            var early = function (event) {
                if (!docEl.classList.contains("intro-pending")) {
                    ["wheel", "keydown", "pointerdown"].forEach(function (name) { window.removeEventListener(name, early); });
                    return;
                }
                if (event.ctrlKey || event.metaKey || event.altKey || event.key === "Shift" || /^F\d/.test(event.key || "")) return;
                if (event.type !== "pointerdown") event.preventDefault();
                docEl.classList.add("tor-eingabe");
            };
            ["wheel", "keydown", "pointerdown"].forEach(function (name) {
                window.addEventListener(name, early, { passive: false });
            });
            // Lädt das Modul noch, wenn die Fahrt vorbei ist, gehört die Seite trotzdem schon dem Besucher
            window.addEventListener("animationend", function (event) {
                if (event.animationName === "tor-ende") docEl.classList.remove("intro-pending", "tor-auf", "tor-eingabe");
            });
            // Im Hintergrund geöffneter Tab: Das Tor wartet, bis jemand hinsieht
            document.addEventListener("visibilitychange", start);
            window.setTimeout(function () {
                if (decided || waiting <= 0) return;
                decided = true;
                docEl.classList.remove("intro-pending");
                window.dispatchEvent(new Event("tor-entfaellt"));
            }, 2500);
        }
    } catch (_) {
        docEl.classList.remove("intro-pending");
    }
})();
