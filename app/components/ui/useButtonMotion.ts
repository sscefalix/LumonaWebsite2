import { useLayoutEffect, useRef } from "react";

const EASING = "cubic-bezier(.22, 1, .36, 1)";
const RESIZE_DURATION = 320;
const REVEAL_DURATION = 260;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type ButtonSize = { key: string; width: number; height: number };

function sizeKey(label: HTMLSpanElement, button: HTMLElement): string {
  const iconClasses = Array.from(label.querySelectorAll("svg"), (icon) =>
    icon.getAttribute("class"),
  );
  return [
    label.textContent,
    label.dataset.concealed,
    button.dataset.size,
    button.dataset.full,
    button.className,
    ...iconClasses,
  ].join("|");
}

export function useButtonMotion() {
  const content = useRef<HTMLSpanElement>(null);
  const previous = useRef<ButtonSize | null>(null);
  const resize = useRef<Animation | null>(null);
  const reveal = useRef<Animation | null>(null);

  // Сохраняем актуальный размер после загрузки шрифтов и смены брейкпоинта.
  useLayoutEffect(() => {
    const button = content.current?.parentElement;
    if (!button) return;

    const observer = new ResizeObserver(() => {
      const size = previous.current;
      if (!size || resize.current?.playState === "running") return;
      size.width = button.offsetWidth;
      size.height = button.offsetHeight;
    });
    observer.observe(button, { box: "border-box" });
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const label = content.current;
    const button = label?.parentElement;
    if (!button || !label) return;

    const key = sizeKey(label, button);
    const last = previous.current;
    if (last?.key === key) return;

    // Если состояние сменилось повторно, продолжаем с текущего размера.
    const running = resize.current?.playState === "running";
    const from = running
      ? { width: button.offsetWidth, height: button.offsetHeight }
      : last;
    resize.current?.cancel();
    reveal.current?.cancel();

    const width = button.offsetWidth;
    const height = button.offsetHeight;
    previous.current = { key, width, height };

    if (
      !from ||
      !width ||
      !from.width ||
      window.matchMedia(REDUCED_MOTION_QUERY).matches
    ) {
      return;
    }

    if (from.width !== width || from.height !== height) {
      resize.current = button.animate(
        [
          {
            width: `${from.width}px`,
            height: `${from.height}px`,
            minHeight: `${from.height}px`,
          },
          {
            width: `${width}px`,
            height: `${height}px`,
            minHeight: `${height}px`,
          },
        ],
        { duration: RESIZE_DURATION, easing: EASING },
      );
    }

    if (!label.dataset.concealed) {
      reveal.current = label.animate(
        [
          {
            opacity: 0,
            transform: "translateY(4px) scale(.97)",
            filter: "blur(2px)",
          },
          { opacity: 1, transform: "none", filter: "blur(0px)" },
        ],
        { duration: REVEAL_DURATION, easing: EASING },
      );
    }
  });

  return content;
}
