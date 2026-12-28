import { useLayoutEffect } from "react";

const REVEAL_EASING = "cubic-bezier(.22,.62,.3,1)";
const ART_DURATION = 760;
const DEFAULT_DURATION = 640;

// До гидратации и без JavaScript контент остаётся видимым.
export function useScrollReveal() {
  useLayoutEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches || !("IntersectionObserver" in window)) return;

    const running = new Map<Element, Animation>();
    const blocks = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    const pending = new Set<HTMLElement>();

    function show(element: HTMLElement): boolean {
      if (!pending.delete(element)) return false;
      observer.unobserve(element);
      element.removeAttribute("data-reveal-pending");
      return true;
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        if (!show(element) || element.matches(":focus-within")) continue;

        const art = element.dataset.reveal === "art";
        const direction = entry.boundingClientRect.top < 0 ? -1 : 1;
        const offset = direction * (art ? 30 : 18);
        const animation = element.animate(
          [
            { opacity: 0, translate: `0 ${offset}px`, scale: art ? 0.94 : 1 },
            { opacity: 1, translate: "0 0", scale: 1 },
          ],
          {
            duration: art ? ART_DURATION : DEFAULT_DURATION,
            delay: Number(element.dataset.delay || 0),
            easing: REVEAL_EASING,
            fill: "backwards",
          },
        );
        const finish = () => {
          if (running.get(element) === animation) running.delete(element);
        };
        animation.onfinish = finish;
        animation.oncancel = finish;
        running.set(element, animation);
      }
    });

    for (const element of blocks) {
      const hiddenBelowFold =
        element.getBoundingClientRect().top >= window.innerHeight;
      if (!hiddenBelowFold || element.matches(":focus-within")) continue;
      pending.add(element);
      element.setAttribute("data-reveal-pending", "");
      observer.observe(element);
    }

    function focus(event: FocusEvent) {
      const target = event.target as Node;
      for (const element of pending) {
        if (element.contains(target)) show(element);
      }
      for (const [element, animation] of running) {
        if (element.contains(target)) animation.finish();
      }
    }

    function stop() {
      for (const element of pending) show(element);
      observer.disconnect();
      for (const animation of running.values()) animation.cancel();
      running.clear();
    }

    preference.addEventListener("change", stop);
    document.addEventListener("focusin", focus);
    return () => {
      stop();
      preference.removeEventListener("change", stop);
      document.removeEventListener("focusin", focus);
    };
  }, []);
}
