/* =====================================================
   BEWEGUNG BEIM SCROLLEN
   Verschiebt Nebel, Fotos und Flatterband ein wenig gegen die Seite und lässt die Dämmerung ausgehen.
   Nur transform und opacity. Ohne JavaScript und bei reduzierter Bewegung steht alles an seinem Platz.

   data-zug="x,y"   Anteil, um den das Element beim Scrollen wandert (0.1 = 10 % der Scrollstrecke)
   data-riss        Flatterband, das sich beim Hereinscrollen von links nach rechts spannt
===================================================== */

import { docEl, motionQuery } from "./state.js";
import { clamp, easeInOutCubic, getScrollY, invLerp } from "./utils.js";

export function initSzene() {
    const sky = document.querySelector(".himmel");
    const items = Array.from(document.querySelectorAll("[data-zug], [data-riss]")).map((el) => {
        const [x = 0, y = 0] = (el.dataset.zug || "").split(",").map(Number);
        return { el, x, y, tear: el.hasAttribute("data-riss") ? el.firstElementChild : null, center: 0, top: 0, near: false };
    });
    if (!items.length && !sky) return;

    let height = 0;
    let skyRoom = 0;
    let ticking = false;

    function measure() {
        // Höhe beim Laden (js/fenster.js), nicht window.innerHeight: sonst ruckt alles mit der Adressleiste
        height = parseFloat(docEl.style.getPropertyValue("--stable-h")) || window.innerHeight;
        const scroll = getScrollY();
        // Auf kurzen Seiten würde der Fuß den verschobenen Himmel mitten im Verlauf abschneiden
        if (sky) skyRoom = Math.max(0, sky.offsetParent.offsetHeight - sky.offsetHeight);
        items.forEach((item) => {
            const box = (item.el.offsetParent || item.el).getBoundingClientRect();
            item.top = box.top + scroll + (item.el.offsetParent ? item.el.offsetTop : 0);
            item.center = item.top + item.el.offsetHeight / 2;
        });
    }

    function draw() {
        ticking = false;
        const scroll = getScrollY();
        if (sky) {
            sky.style.opacity = 1 - clamp(scroll / (height * 2.6), 0, 1);
            sky.style.transform = `translate3d(0, ${Math.min(Math.min(scroll, height * 2.6) * 0.45, skyRoom)}px, 0)`;
        }
        items.forEach((item) => {
            if (!item.near) return;
            const offset = clamp(scroll + height / 2 - item.center, -height, height);
            if (item.tear) {
                const progress = easeInOutCubic(invLerp(height * 1.02, height * 0.68, item.center - scroll));
                item.el.style.transform = `translate3d(${(progress - 1) * 100}%, 0, 0)`;
                item.tear.style.transform = `translate3d(${(1 - progress) * 100}%, 0, 0)`;
            } else {
                item.el.style.transform = `translate3d(${offset * item.x}px, ${offset * item.y}px, 0)`;
            }
        });
    }

    function request() {
        if (ticking || motionQuery.matches) return;
        ticking = true;
        window.requestAnimationFrame(draw);
    }

    function reset() {
        [sky, ...items.map((item) => item.el), ...items.map((item) => item.tear)].forEach((el) => {
            if (!el) return;
            el.style.transform = "";
            el.style.opacity = "";
        });
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            // Beim Band zählt der feste Rahmen, nicht das verschobene Stück
            items.filter((item) => (item.tear ? item.el.parentElement : item.el) === entry.target).forEach((item) => { item.near = entry.isIntersecting; });
        });
        request();
    }, { rootMargin: "60% 0px" });
    items.forEach((item) => observer.observe(item.tear ? item.el.parentElement : item.el));

    measure();
    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("load", () => { measure(); request(); });
    // Ändert sich die Seitenhöhe (Schrift geladen, Formular abgeschickt, Drehen), neu messen
    new ResizeObserver(() => { measure(); request(); }).observe(document.body);
    motionQuery.addEventListener("change", () => (motionQuery.matches ? reset() : request()));
}
