/* =====================================================
   FORTSCHRITTSBASIERTES CINEMATIC INTRO
===================================================== */

import { INTRO_CONFIG } from "./config.js";
import { docEl, heroSection, motionQuery, setBackgroundInert } from "./state.js";
import { clamp, easeInOutQuad, easeOutCubic, getScrollY, invLerp } from "./utils.js";

let abortActiveIntro = null;

// Läuft das Intro noch, sofort lautlos beenden (z. B. nach Rückkehr aus dem Browser-Cache)
export function abortIntro() {
    if (abortActiveIntro) abortActiveIntro();
}

// Notfall-Freigabe: Seite nutzbar machen, egal in welchem Zustand das Intro hängt
export function releaseIntro() {
    docEl.classList.remove("intro-pending");
    document.body.classList.remove("intro-active");
    const introEl = document.getElementById("introScreen");
    if (introEl) introEl.hidden = true;
    setBackgroundInert(false);
}

export function initIntro() {
    const introScreen = document.getElementById("introScreen");
    const introSkipButton = document.getElementById("introSkipButton");

    if (!introScreen || !introSkipButton) {
        docEl.classList.remove("intro-pending");
        document.body.classList.remove("intro-active");
        return;
    }

    let hasSeenIntro = false;
    if (!INTRO_CONFIG.forceAlwaysShowInDev) {
        try {
            hasSeenIntro = window.sessionStorage.getItem(INTRO_CONFIG.sessionKey) === "1";
        } catch (_) {
            hasSeenIntro = false;
        }
    }

    const hasHash = Boolean(window.location.hash && window.location.hash !== "#");
    const currentScrollY = getScrollY();
    const wasPreparedInHead = docEl.classList.contains("intro-pending");

    if (
        motionQuery.matches ||
        hasSeenIntro ||
        hasHash ||
        currentScrollY > 10 ||
        (!wasPreparedInHead && !INTRO_CONFIG.forceAlwaysShowInDev)
    ) {
        docEl.classList.remove("intro-pending");
        document.body.classList.remove("intro-active");
        introScreen.hidden = true;
        return;
    }

    // Zustände: "active" | "completing" | "completed"
    let state = "active";
    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = null;
    const startedAtTop = getScrollY() <= 10;

    // Touch-Tracking-Variablen (pro Geste konstant gehalten)
    let activeTouchId = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartProgress = 0;
    let currentGestureFullDistancePx = INTRO_CONFIG.minTouchDistancePx;
    let isHorizontalGesture = false;

    introScreen.hidden = false;
    document.body.classList.add("intro-active");
    docEl.classList.remove("intro-pending");

    setBackgroundInert(true);

    function computeTouchFullDistancePx() {
        const vhDistance = window.innerHeight * INTRO_CONFIG.touchViewportRatio;
        return clamp(vhDistance, INTRO_CONFIG.minTouchDistancePx, INTRO_CONFIG.maxTouchDistancePx);
    }

    function applyVisualProgress(p) {
        const pLead = INTRO_CONFIG.phaseLeadInEnd;
        const pCurtain = INTRO_CONFIG.phaseCurtainEnd;

        const phase1 = invLerp(0, pLead, p);
        const phase2 = easeInOutQuad(invLerp(pLead, pCurtain, p));
        const phase3 = easeOutCubic(invLerp(pCurtain, 1, p));

        const logoScale = 1 - 0.015 * phase1 - 0.115 * phase2 - 0.05 * phase3;
        const logoY = -(6 * phase1) - 38 * phase2 - 26 * phase3;
        const logoOpacity = 1 - 0.15 * phase2 - 0.85 * phase3;

        const glowScale = 1 + 0.12 * phase1 + 0.18 * phase2;
        const glowOpacity = 0.65 + 0.25 * phase1 - 0.55 * phase2 - 0.35 * phase3;

        const bgOpacity = 1 - 0.22 * phase2 - 0.78 * phase3;

        // Hinweis & Fortschrittsbalken treten zurück, Skip-Button bleibt bis Phase 3 klar sichtbar
        const hintFade = clamp(invLerp(0.08, 0.62, p), 0, 1);
        const hintOpacity = 1 - hintFade;
        const hintY = 10 * hintFade;
        const skipOpacity = 1 - 0.85 * phase3;

        introScreen.style.setProperty("--intro-progress", p.toFixed(4));
        introScreen.style.setProperty("--intro-logo-scale", logoScale.toFixed(4));
        introScreen.style.setProperty("--intro-logo-y", `${logoY.toFixed(2)}px`);
        introScreen.style.setProperty("--intro-logo-opacity", clamp(logoOpacity, 0, 1).toFixed(4));
        introScreen.style.setProperty("--intro-glow-scale", glowScale.toFixed(4));
        introScreen.style.setProperty("--intro-glow-opacity", clamp(glowOpacity, 0, 1).toFixed(4));
        introScreen.style.setProperty("--intro-bg-opacity", clamp(bgOpacity, 0, 1).toFixed(4));
        introScreen.style.setProperty("--intro-hint-opacity", hintOpacity.toFixed(4));
        introScreen.style.setProperty("--intro-hint-y", `${hintY.toFixed(2)}px`);
        introScreen.style.setProperty("--intro-skip-opacity", clamp(skipOpacity, 0.15, 1).toFixed(4));
    }

    function ensureAnimationLoop() {
        if (rafId !== null || state === "completed") return;
        rafId = window.requestAnimationFrame(stepAnimation);
    }

    function stepAnimation() {
        rafId = null;
        if (state === "completed") return;

        const diff = targetProgress - currentProgress;
        if (Math.abs(diff) > 0.0015) {
            currentProgress += diff * INTRO_CONFIG.smoothingFactor;
        } else {
            currentProgress = targetProgress;
        }

        applyVisualProgress(currentProgress);

        if (targetProgress >= 1 && currentProgress >= 0.992) {
            completeIntro(false, true);
            return;
        }

        if (Math.abs(targetProgress - currentProgress) > 0.0015 || state === "completing") {
            ensureAnimationLoop();
        }
    }

    function cleanupIntroListeners() {
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("touchstart", onTouchStart);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("touchend", onTouchEnd);
        window.removeEventListener("touchcancel", onTouchCancel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("scroll", onUnexpectedScrollRestore);
        motionQuery.removeEventListener("change", onMotionPreferenceChange);
    }

    function completeIntro(moveFocusToHero, markAsSeen) {
        if (state === "completed") return;
        state = "completed";

        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }

        cleanupIntroListeners();

        if (markAsSeen) {
            try {
                window.sessionStorage.setItem(INTRO_CONFIG.sessionKey, "1");
            } catch (_) {
                // SessionStorage optional
            }
        }

        const focusWasInsideIntro = introScreen.contains(document.activeElement);

        docEl.classList.remove("intro-pending");
        document.body.classList.remove("intro-active");
        setBackgroundInert(false);
        introScreen.hidden = true;

        // Nur wenn das Intro wirklich am Seitenanfang gestartet wurde, evtl. minimalen Drift sofort korrigieren
        const currentY = getScrollY();
        if (startedAtTop && currentY > 0 && currentY < 120 && markAsSeen) {
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        }

        if ((moveFocusToHero || focusWasInsideIntro) && heroSection) {
            heroSection.focus({ preventScroll: true });
        }
    }

    abortActiveIntro = () => completeIntro(false, false);

    // Falls der Browser nach Script-Start noch eine gespeicherte tiefere Scrollposition wiederherstellt:
    // Intro sofort lautlos freigeben, ohne an den Seitenanfang zu springen.
    function onUnexpectedScrollRestore() {
        if (state === "completed") return;
        const y = getScrollY();
        if (y > 40) {
            completeIntro(false, false);
        }
    }

    function normalizeWheelDelta(event) {
        let deltaY = event.deltaY;
        if (event.deltaMode === 1) {
            deltaY *= 24;
        } else if (event.deltaMode === 2) {
            deltaY *= window.innerHeight * 0.85;
        }
        return clamp(deltaY, -INTRO_CONFIG.maxSingleWheelStepPx, INTRO_CONFIG.maxSingleWheelStepPx);
    }

    function onWheel(event) {
        if (state !== "active") return;
        if (event.ctrlKey || event.metaKey) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY) * 1.3) return;

        const deltaPx = normalizeWheelDelta(event);
        if (Math.abs(deltaPx) < 0.5) return;

        targetProgress = clamp(targetProgress + deltaPx / INTRO_CONFIG.wheelDistancePx, 0, 1);

        if (targetProgress >= 1) {
            state = "completing";
        }

        ensureAnimationLoop();
    }

    function onTouchStart(event) {
        if (state !== "active") return;

        if (event.touches.length !== 1) {
            activeTouchId = null;
            return;
        }

        const touch = event.touches[0];
        activeTouchId = touch.identifier;
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchStartProgress = targetProgress;
        // Strecke einmalig beim Start der Geste berechnen (stabil gegen Browserleisten-Resize)
        currentGestureFullDistancePx = computeTouchFullDistancePx();
        isHorizontalGesture = false;
    }

    function onTouchMove(event) {
        if (state !== "active" || activeTouchId === null) return;
        if (event.touches.length !== 1) return;

        const touch = event.touches[0];
        if (touch.identifier !== activeTouchId) return;

        const deltaX = touchStartX - touch.clientX;
        const deltaY = touchStartY - touch.clientY;

        if (!isHorizontalGesture && Math.abs(deltaX) > Math.abs(deltaY) * 1.25 && Math.abs(deltaX) > 12) {
            isHorizontalGesture = true;
        }
        if (isHorizontalGesture) return;

        targetProgress = clamp(touchStartProgress + deltaY / currentGestureFullDistancePx, 0, 1);

        if (targetProgress >= 1) {
            state = "completing";
        }

        ensureAnimationLoop();
    }

    function onTouchEnd(event) {
        if (activeTouchId === null) return;

        const endedTouch = Array.from(event.changedTouches || []).find((t) => t.identifier === activeTouchId);
        if (!endedTouch && event.touches && event.touches.length > 0) return;

        activeTouchId = null;
        if (state !== "active") return;

        if (targetProgress >= INTRO_CONFIG.touchCommitThreshold) {
            targetProgress = 1;
            state = "completing";
        } else {
            targetProgress = 0;
        }
        ensureAnimationLoop();
    }

    // Abgebrochene Geste (touchcancel) bestätigt niemals automatisch das Intro
    function onTouchCancel() {
        if (activeTouchId === null) return;
        activeTouchId = null;

        if (state === "completing") {
            state = "active";
        }
        if (state === "active") {
            targetProgress = 0;
            ensureAnimationLoop();
        }
    }

    function onKeyDown(event) {
        if (state !== "active" && state !== "completing") return;

        if (event.key === "Escape") {
            event.preventDefault();
            completeIntro(true, true);
            return;
        }

        if (event.key === "Tab") {
            event.preventDefault();
            introSkipButton.focus();
            return;
        }

        if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
            if (document.activeElement === introSkipButton && event.key === " ") {
                return;
            }
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 0.28 : 0.55;
            targetProgress = clamp(targetProgress + step, 0, 1);
            if (targetProgress >= 1) {
                state = "completing";
            }
            ensureAnimationLoop();
        } else if (event.key === "ArrowUp" || event.key === "PageUp") {
            event.preventDefault();
            targetProgress = clamp(targetProgress - 0.28, 0, 1);
            ensureAnimationLoop();
        }
    }

    function onMotionPreferenceChange(event) {
        if (event.matches && state !== "completed") {
            completeIntro(false, true);
        }
    }

    introSkipButton.addEventListener("click", () => {
        completeIntro(true, true);
    });

    applyVisualProgress(0);

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchCancel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onUnexpectedScrollRestore, { passive: true });
    motionQuery.addEventListener("change", onMotionPreferenceChange);
}
