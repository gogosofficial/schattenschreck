/* =====================================================
   ERSATZTEXT FÜR LOGOS, DIE NICHT LADEN
   Gilt für <img data-fallback>; der Text steht im Element direkt dahinter (.img-fallback-text).
===================================================== */

export function initImageFallbacks() {
    document.querySelectorAll("img[data-fallback]").forEach((img) => {
        const markBroken = () => img.classList.add("img-broken");
        img.addEventListener("error", markBroken);
        // Fehler kann schon vor dem Start dieses Moduls passiert sein
        if (img.complete && img.naturalWidth === 0) markBroken();
    });
}
