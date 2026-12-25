/* =====================================================
   HILFSFUNKTIONEN OHNE ZUSTAND
===================================================== */

export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function invLerp(a, b, v) {
    if (a === b) return 0;
    return clamp((v - a) / (b - a), 0, 1);
}

export function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

export function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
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
