/* Läuft synchron im <head> aller Unterseiten (Impressum, Datenschutz, Login, Dashboard, 404, Newsletter-Danke).
   Setzt einen kurzen Merker: Wer von hier zur Startseite zurückkommt, sieht das Intro nicht noch einmal.
   js/intro-preflight.js liest und löscht ihn. Bewusst kein Modul und in ES5-Syntax. */
(function () {
    function remember() {
        try {
            window.sessionStorage.setItem("schattenschreck_von_unterseite", "1");
        } catch (_) {
            // Speicher gesperrt: Dann kommt das Intro eben noch einmal
        }
    }
    remember();
    // Zurück oder Vor aus dem Browser-Cache: Das Skript läuft nicht neu, die Seite wird nur wieder gezeigt
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) remember();
    });
})();
