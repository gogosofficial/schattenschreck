/* =====================================================
   HILFSFUNKTIONEN OHNE ZUSTAND
===================================================== */

// Weicher Übergang von 0 auf 1, während x von a nach b läuft
export function ease(a, b, x) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
}

export function getScrollY() {
    return window.scrollY || window.pageYOffset || 0;
}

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
