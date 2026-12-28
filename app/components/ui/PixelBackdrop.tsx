"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const motifs = {
  heart:
    "M2 2h3v1h2V2h3v1h1v4h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1V3h1z M3 4v2h1V5h1V4z",
  spark: "M5 0h2v3h1v1h1v1h3v2H9v1H8v1H7v3H5V9H4V8H3V7H0V5h3V4h1V3h1z",
  pick: "M3 0h5v1h2v1h1v2h1v5h-2V6H9V5H8v1H7v1H6v1H5v1H4v1H3v1H2v1H0v-2h1V9h1V8h1V7h1V6h1V5h1V4h1V3H6V2H3z",
  gem: "M3 1h6v1h2v2h1v3h-1v1h-1v1H9v1H8v1H7v1H5v-1H4v-1H3V9H2V8H1V7H0V4h1V2h2z M4 3v1H3v2h2V5h3V3z",
  sprout:
    "M0 2h4v1h1v1h1v2H5v1H2V6H1V5H0z M7 4h1V3h4v3h-1v1H9v1H7v4H5V8H4V7h2V6h1z",
  shards: "M0 4h4v4H0z M5 1h2v2H5z M8 8h3v3H8z",
};

type Shape = keyof typeof motifs;
// Проценты по ширине и высоте страницы, размер в пикселях и угол наклона.
type Placement = readonly [
  shape: Shape,
  xPercent: number,
  yPercent: number,
  sizePx: number,
  angleDeg: number,
];

const PLACEMENTS: readonly Placement[] = [
  ["shards", 9, 1, 38, 0],
  ["gem", 97, 6, 48, 14],
  ["spark", 2, 10, 25, 0],
  ["pick", 68, 15, 65, -12],
  ["shards", 45, 17, 34, 0],
  ["sprout", 3, 21, 54, -9],
  ["heart", 97, 25, 39, 12],
  ["gem", 14, 28, 54, -14],
  ["spark", 61, 29, 22, 0],
  ["shards", 98, 34, 55, 0],
  ["pick", 2, 38, 62, -8],
  ["sprout", 77, 41, 46, 13],
  ["shards", 32, 43, 42, 0],
  ["spark", 94, 47, 31, 0],
  ["heart", 54, 51, 42, -8],
  ["gem", 3, 53, 38, 16],
  ["pick", 87, 55, 58, 12],
  ["sprout", 98, 60, 53, 0],
  ["shards", 2, 64, 46, 0],
  ["spark", 37, 67, 28, 0],
  ["heart", 82, 69, 45, 9],
  ["pick", 5, 73, 56, -16],
  ["shards", 40, 77, 55, 0],
  ["gem", 97, 79, 45, 9],
  ["sprout", 22, 82, 56, -7],
  ["spark", 65, 84, 34, 0],
  ["heart", 2, 89, 46, -10],
  ["shards", 88, 92, 40, 0],
  ["pick", 49, 94, 52, 16],
  ["spark", 98, 97, 33, 0],
  ["spark", 62, 1, 25, 0],
  ["sprout", 2, 4, 36, 10],
  ["shards", 95, 12, 35, 0],
  ["heart", 22, 14, 33, 8],
  ["spark", 86, 16, 44, -15],
  ["pick", 98, 19, 42, 9],
  ["gem", 43, 23, 38, 6],
  ["shards", 2, 27, 38, 0],
  ["spark", 76, 31, 32, -8],
  ["heart", 18, 35, 36, -4],
  ["sprout", 97, 39, 43, 10],
  ["gem", 52, 40, 42, -7],
  ["spark", 3, 45, 28, 0],
  ["shards", 97, 50, 42, 0],
  ["heart", 28, 55, 40, -8],
  ["spark", 2, 58, 30, 0],
  ["gem", 64, 62, 43, -12],
  ["shards", 97, 66, 52, 0],
  ["sprout", 19, 68, 34, 8],
  ["spark", 92, 72, 39, 0],
  ["shards", 2, 78, 40, 0],
  ["heart", 69, 81, 33, 11],
  ["gem", 3, 84, 36, -12],
  ["spark", 97, 87, 30, 0],
  ["sprout", 34, 91, 38, 7],
  ["shards", 9, 94, 37, 0],
  ["spark", 74, 98, 26, 0],
];

const ACCOUNT_PLACEMENTS: readonly Placement[] = [
  ["gem", 3, 16, 38, 12],
  ["shards", 48, 11, 30, -15],
  ["pick", 97, 31, 42, -14],
  ["spark", 17, 56, 24, 7],
  ["sprout", 3, 77, 44, 12],
  ["heart", 97, 69, 32, -10],
  ["shards", 34, 93, 42, 18],
  ["spark", 83, 96, 26, -12],
];

const REPEL_DISTANCE = 300;
const REPEL_STRENGTH = 24;
const MIN_REPEL_DISTANCE = 45;

function isAccountRoute(pathname: string): boolean {
  return pathname === "/account" || pathname.startsWith("/account/");
}

function offset(value: number, force: number, centered: boolean): string {
  const shift = value * force;
  return centered ? `calc(-50% + ${shift}px)` : `${shift}px`;
}

export function PixelBackdrop() {
  const layerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const layout = isAccountRoute(pathname) ? ACCOUNT_PLACEMENTS : PLACEMENTS;

  useEffect(() => {
    const root = layerRef.current;
    if (!root) return;

    const icons = Array.from(root.querySelectorAll<SVGSVGElement>("svg"));
    const headerIcons = Array.from(
      document.querySelectorAll<SVGSVGElement>(".barPixel svg"),
    );
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    let pointer: PointerEvent | null = null;

    function repel(
      icon: SVGSVGElement,
      x: number,
      y: number,
      centered: boolean,
    ) {
      if (!pointer) {
        if (icon.style.translate) icon.style.removeProperty("translate");
        return;
      }
      const dx = x - pointer.clientX;
      const dy = y - pointer.clientY;
      const distance = Math.hypot(dx, dy);
      if (distance >= REPEL_DISTANCE) {
        if (icon.style.translate) icon.style.removeProperty("translate");
        return;
      }
      const force =
        ((1 - distance / REPEL_DISTANCE) * REPEL_STRENGTH) /
        Math.max(distance, MIN_REPEL_DISTANCE);
      icon.style.translate = `${offset(dx, force, centered)} ${offset(dy, force, centered)}`;
    }

    function update() {
      frame = 0;
      const rect = layerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const bounds = headerIcons.map(
        (icon) => icon.parentElement?.getBoundingClientRect() ?? null,
      );
      headerIcons.forEach((icon, index) => {
        const box = bounds[index];
        if (!box) return;
        repel(icon, box.left + box.width / 2, box.top + box.height / 2, false);
      });
      icons.forEach((icon, index) => {
        const placement = layout[index];
        if (!placement) return;
        const [, x, y] = placement;
        repel(
          icon,
          rect.left + (rect.width * x) / 100,
          rect.top + (rect.height * y) / 100,
          true,
        );
      });
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function move(event: PointerEvent) {
      if (!motion.matches || event.pointerType !== "mouse") return;
      pointer = event;
      schedule();
    }

    function reset() {
      if (!pointer) return;
      pointer = null;
      schedule();
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("scroll", reset);
    window.addEventListener("blur", reset);
    document.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", reset);
      window.removeEventListener("blur", reset);
      document.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
      icons.forEach((icon) => icon.style.removeProperty("translate"));
      headerIcons.forEach((icon) => icon.style.removeProperty("translate"));
    };
  }, [layout]);

  return (
    <div ref={layerRef} className="pixelBackdrop" aria-hidden="true">
      {layout.map(([shape, x, y, size, angle], index) => (
        <svg
          key={index}
          viewBox="0 0 12 12"
          fill="currentColor"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: `${size}px`,
            rotate: `${angle}deg`,
            animationDuration: `${4 + ((index * 7) % 13) * 0.35}s`,
            animationDelay: `${-((index * 1.73) % 12)}s`,
          }}
        >
          <path fillRule="evenodd" d={motifs[shape]} />
        </svg>
      ))}
    </div>
  );
}
