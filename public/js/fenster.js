/* Läuft synchron im <head> jeder Seite vor dem ersten Bild: meldet „JavaScript da“ und hält die Fensterhöhe fest.
   Bewusst kein Modul und in ES5-Syntax.

   Am Handy klappt die Adressleiste beim Scrollen ein und aus. In manchen Browsern ändern sich dabei vh, svh, dvh
   und max-height im @media, dann springt die Seite. Darum werden die Werte beim Laden einmal gemessen. Das CSS
   rechnet mit --vh-100, --svh-100, --dvh-100 und --stable-h, statt max-height gilt die Klasse is-h560.
   Neu gemessen wird nur bei neuer Breite (Drehen), am PC mit Maus auch bei neuer Höhe. */
(function () {
    var docEl = document.documentElement;
    docEl.classList.add("js-enabled");

    var stableWidth = 0;
    function measureHeight() {
        var height = Math.min(window.innerHeight, docEl.clientHeight || window.innerHeight);
        if (!height) return; // Noch unsichtbarer Tab: bis zur ersten echten Größe gelten die Werte aus grundlagen.css
        stableWidth = docEl.clientWidth;
        docEl.style.setProperty("--stable-h", height + "px");
        var probe = document.createElement("div");
        probe.style.position = "fixed";
        probe.style.visibility = "hidden";
        docEl.appendChild(probe);
        ["vh", "svh", "dvh"].forEach(function (unit) {
            probe.style.height = "100" + unit; // Kennt der Browser die Einheit nicht, bleibt der Wert davor
            docEl.style.setProperty("--" + unit + "-100", probe.getBoundingClientRect().height + "px");
        });
        docEl.removeChild(probe);
        var flat = Boolean(window.matchMedia) && window.matchMedia("(max-height: 560px)").matches;
        docEl.classList[flat ? "add" : "remove"]("is-h560");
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

    // Notfall: Konnten die Module nicht geladen werden (Netzfehler, sehr alter Browser), gilt der Zustand ohne JavaScript
    // oder hängen sie länger als 6 Sekunden. Kommen sie danach doch noch, läuft alles außer dem Tor (modules/seite.js)
    function release() {
        if (window.__schattenschreckInitialized) return;
        docEl.classList.remove("intro-pending");
        docEl.classList.remove("js-enabled");
    }
    window.addEventListener("load", release);
    window.setTimeout(release, 6000);
})();
