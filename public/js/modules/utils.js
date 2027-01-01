/* =====================================================
   HILFSFUNKTIONEN OHNE ZUSTAND
===================================================== */

export function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(
        container.querySelectorAll(
            'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
        )
    ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
}

// Ist das Element noch im Dokument, sichtbar und fokussierbar?
export function canReceiveFocus(el) {
    return Boolean(
        el &&
        typeof el.focus === "function" &&
        document.contains(el) &&
        el.offsetParent !== null
    );
}
