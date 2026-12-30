"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function XpMeter({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  return (
    <div
      className="xpMeter"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.min(max, value)}
      aria-valuemax={max}
    >
      <motion.i
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.min(1, value / Math.max(1, max)) }}
        transition={{ duration: 0.65, ease: [0.22, 0.72, 0.24, 1] }}
      />
    </div>
  );
}

export function RelicCard({
  image,
  variant = "",
  index = 0,
  children,
}: {
  image: string;
  variant?: string;
  index?: number;
  children: ReactNode;
}) {
  return (
    <motion.div
      className="relicSlot"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.38, delay: 0.045 * index }}
    >
      <div className={`relic ${variant}`}>
        <div className="relicArt">
          <img src={`/${image}.webp`} alt="" draggable={false} />
        </div>
        {children}
      </div>
    </motion.div>
  );
}
