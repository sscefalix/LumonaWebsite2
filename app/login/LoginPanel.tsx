"use client";

import { motion, useTransform } from "framer-motion";
import type { ReactNode } from "react";
import { useParallax } from "../hooks/useParallax";

export function LoginPanel({ children }: { children: ReactNode }) {
  const { x, y, handlers } = useParallax(30, 20, 90, 20);
  const distantX = useTransform(x, (value) => -value * 0.45);
  const distantY = useTransform(y, (value) => -value * 0.45);

  return (
    <div className="loginPanel" {...handlers}>
      <div className="loginScene" aria-hidden="true">
        <div className="loginLandscape">
          <motion.div
            className="loginGrotto"
            style={{ x: distantX, y: distantY }}
          />
        </div>
        <motion.img
          className="loginChest"
          src="/discord-chest.webp"
          alt=""
          draggable={false}
          fetchPriority="high"
          style={{ x, y }}
        />
      </div>
      {children}
    </div>
  );
}
