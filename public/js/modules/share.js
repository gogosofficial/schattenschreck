/* =====================================================
   „FREUNDEN SCHICKEN“
   Teilen-Menü des Geräts, sonst Link kopieren, sonst Link anzeigen.
   Titel und Text stehen als data-Attribute am Button in index.html.
===================================================== */

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (_) {
        // Ältere Browser oder fehlende Berechtigung: klassischer Weg über ein unsichtbares Feld
    }

    const previousFocus = document.activeElement;
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.className = "sr-only";
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try {
        copied = document.execCommand("copy");
    } catch (_) {
        copied = false;
    }
    field.remove();
    if (previousFocus) previousFocus.focus({ preventScroll: true });
    return copied;
}

export function initShare() {
    const button = document.getElementById("shareButton");
    const status = document.getElementById("shareStatus");
    if (!button || !status) return;

    const canonical = document.querySelector('link[rel="canonical"]');
    const url = canonical ? canonical.href : `${window.location.origin}/`;

    button.addEventListener("click", async () => {
        status.textContent = "";

        if (typeof navigator.share === "function") {
            try {
                await navigator.share({
                    title: button.dataset.shareTitle,
                    text: button.dataset.shareText,
                    url
                });
                return;
            } catch (err) {
                // Teilen-Menü selbst geschlossen: nichts weiter tun
                if (err && err.name === "AbortError") return;
            }
        }

        status.textContent = (await copyText(url))
            ? "Der Link ist kopiert. Du kannst ihn jetzt verschicken."
            : `Das Kopieren hat nicht geklappt. Hier ist der Link: ${url}`;
    });
}
