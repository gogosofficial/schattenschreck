/* =====================================================
   ERLEBNIS: FOTOWECHSEL BEIM SCROLLEN (NUR AM PC)
   Der Punkt in der Bildschirmmitte ist aktiv, links blendet das passende Foto ein.
   Ohne JavaScript bleiben alle Punkte hell und das erste Foto steht.
===================================================== */

export function initExperience() {
    const list = document.getElementById("experienceList");
    const photos = Array.from(document.querySelectorAll("#experienceStage img"));
    const items = list ? Array.from(list.children) : [];
    if (!("IntersectionObserver" in window) || items.length === 0 || photos.length !== items.length) return;

    function activate(index) {
        items.forEach((item, i) => item.classList.toggle("is-active", i === index));
        photos.forEach((photo, i) => photo.classList.toggle("is-active", i === index));
    }

    list.classList.add("is-tracking");
    activate(0);

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) activate(items.indexOf(entry.target));
            });
        },
        { rootMargin: "-50% 0px -50% 0px" }
    );
    items.forEach((item) => observer.observe(item));
}
