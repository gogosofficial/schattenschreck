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

            // Bilder des Tors sofort laden, damit es gleich vollständig dasteht
            ["daemmerung", "fluegel-umriss", "pfosten-umriss", "zaun-umriss", "nebel-hinten", "nebel-grau"].forEach(function (name) {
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
})();
