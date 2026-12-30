import type { Section } from "./profile";
import { useLayoutEffect, useRef, useState } from "react";

export function useTabTransition(selected: Section) {
  const [tab, display] = useState(selected);
  const body = useRef<HTMLDivElement>(null);
  const previousHeight = useRef<number | null>(null);
  const latest = useRef(selected);
  const leaving = selected !== tab;

  useLayoutEffect(() => {
    latest.current = selected;
  }, [selected]);

  // Повторные нажатия меняют цель, не перезапуская уход текущей вкладки.
  useLayoutEffect(() => {
    const node = body.current;
    if (!node || !leaving) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => {
      // При быстрых переключениях берём текущую высоту прямо в ходе перехода.
      previousHeight.current = preference.matches
        ? null
        : node.getBoundingClientRect().height;
      display(latest.current);
    };
    if (preference.matches) {
      finish();
      return;
    }
    const exit = node.animate(
      [
        { opacity: 1, translate: "0 0" },
        { opacity: 0, translate: "0 -9px" },
      ],
      { duration: 155, easing: "cubic-bezier(.4,0,.8,.5)", fill: "forwards" },
    );
    exit.onfinish = finish;
    preference.addEventListener("change", finish);
    return () => {
      preference.removeEventListener("change", finish);
      exit.onfinish = null;
      exit.cancel();
    };
  }, [leaving]);

  useLayoutEffect(() => {
    const node = body.current;
    const from = previousHeight.current;
    previousHeight.current = null;
    if (!node || from === null) return;

    const to = node.getBoundingClientRect().height;
    if (Math.abs(to - from) < 1) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;
    // Ограничиваем только нижний край, сохраняя выступающие иллюстрации.
    const clipPath = "inset(-150px -80px 0)";
    const resize = node.animate(
      [
        { height: from + "px", clipPath },
        { height: to + "px", clipPath },
      ],
      { duration: 440, easing: "cubic-bezier(.25,.65,.25,1)" },
    );
    const cancel = () => resize.cancel();
    preference.addEventListener("change", cancel);
    return () => {
      preference.removeEventListener("change", cancel);
      cancel();
    };
  }, [tab]);

  return { tab, body, leaving };
}
