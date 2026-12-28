"use client";
import { motion, useReducedMotion } from "framer-motion";
import { Play } from "lucide-react";
import { Button } from "./Button";

// Adapted from Shimmer Button by chamaac (MIT), 21st.dev/@chamaac/components/shimmer-button
const SHIMMER_ANIMATION = { backgroundPosition: ["0% 0%", "-200% 0%"] };
const SHIMMER_TRANSITION = {
  repeat: Infinity,
  duration: 1.75,
  repeatDelay: 3,
  ease: "linear" as const,
};

export function Join() {
  const reduce = useReducedMotion();
  return (
    <Button
      href="#start"
      startIcon={<Play size={17} fill="currentColor" aria-hidden />}
    >
      <motion.span
        className="shimmer"
        animate={reduce ? {} : SHIMMER_ANIMATION}
        transition={SHIMMER_TRANSITION}
      >
        Начать играть
      </motion.span>
    </Button>
  );
}
