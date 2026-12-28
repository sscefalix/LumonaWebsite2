"use client";
import { useReducedMotion, useSpring } from "framer-motion";
import type { PointerEvent } from "react";

export function useParallax(
  width: number,
  height: number,
  stiffness: number,
  damping: number,
) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness, damping });
  const y = useSpring(0, { stiffness, damping });

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - rect.left) / rect.width - 0.5) * width);
    y.set(((event.clientY - rect.top) / rect.height - 0.5) * height);
  }

  function onPointerLeave() {
    x.set(0);
    y.set(0);
  }

  return { x, y, reduce, handlers: { onPointerMove, onPointerLeave } };
}
