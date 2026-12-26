/* =====================================================
   FAQ-ACCORDION (ZENTRAL KOORDINIERTE ANIMATIONEN)
===================================================== */

import { state } from "./state.js";

export function initFaq() {
    const faqItems = Array.from(document.querySelectorAll(".faq-item"));
    if (faqItems.length === 0) return;

    const controllers = new Map();

    function cancelItemAnimation(details) {
        const ctrl = controllers.get(details);
        if (ctrl && ctrl.animation) {
            ctrl.animation.onfinish = null;
            ctrl.animation.oncancel = null;
            ctrl.animation.cancel();
            ctrl.animation = null;
        }
        if (ctrl && ctrl.answer) {
            ctrl.answer.style.height = "";
        }
    }

    function closeDetailsItem(details, animate) {
        const ctrl = controllers.get(details);
        if (!ctrl || !details.open) return;

        cancelItemAnimation(details);

        if (!animate || state.reduceMotion || typeof ctrl.answer.animate !== "function") {
            details.open = false;
            return;
        }

        const startHeight = `${ctrl.answer.offsetHeight}px`;
        const anim = ctrl.answer.animate([{ height: startHeight }, { height: "0px" }], {
            duration: 220,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)"
        });
        ctrl.animation = anim;

        anim.onfinish = () => {
            if (ctrl.animation !== anim) return;
            ctrl.animation = null;
            details.open = false;
            ctrl.answer.style.height = "";
        };

        anim.oncancel = () => {
            if (ctrl.animation === anim) {
                ctrl.animation = null;
            }
            ctrl.answer.style.height = "";
        };
    }

    function openDetailsItem(details, animate) {
        const ctrl = controllers.get(details);
        if (!ctrl) return;

        cancelItemAnimation(details);
        details.open = true;

        if (!animate || state.reduceMotion || typeof ctrl.answer.animate !== "function") {
            return;
        }

        const endHeight = `${ctrl.inner.offsetHeight}px`;
        const anim = ctrl.answer.animate([{ height: "0px" }, { height: endHeight }], {
            duration: 250,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)"
        });
        ctrl.animation = anim;

        anim.onfinish = () => {
            if (ctrl.animation !== anim) return;
            ctrl.animation = null;
            ctrl.answer.style.height = "";
        };

        anim.oncancel = () => {
            if (ctrl.animation === anim) {
                ctrl.animation = null;
            }
            ctrl.answer.style.height = "";
        };
    }

    faqItems.forEach((details) => {
        const summary = details.querySelector(".faq-question");
        const answer = details.querySelector(".faq-answer");
        const inner = details.querySelector(".faq-answer-inner");
        if (!summary || !answer || !inner) return;

        controllers.set(details, {
            summary,
            answer,
            inner,
            animation: null
        });

        summary.addEventListener("click", (event) => {
            event.preventDefault();

            const ctrl = controllers.get(details);
            const isCurrentlyClosing = Boolean(ctrl && ctrl.animation && details.open);

            if (details.open && !isCurrentlyClosing) {
                closeDetailsItem(details, true);
            } else {
                faqItems.forEach((other) => {
                    if (other !== details && other.open) {
                        closeDetailsItem(other, true);
                    }
                });
                openDetailsItem(details, true);
            }
        });
    });

    // Link direkt zu einer Frage (z. B. #frage-alter): Die Antwort ist schon offen, wenn man ankommt
    function openLinkedItem(hash) {
        const target = faqItems.find((item) => item.id && `#${item.id}` === hash);
        if (!target) return;
        faqItems.forEach((other) => {
            if (other !== target) closeDetailsItem(other, false);
        });
        openDetailsItem(target, false);
    }
    document.addEventListener("click", (event) => {
        const link = event.target.closest('a[href^="#frage-"]');
        if (link) openLinkedItem(link.getAttribute("href"));
    });
    openLinkedItem(window.location.hash);
}
