"use client";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import { MotionConfig } from "framer-motion";
export function MotionProvider({ children }: { children: React.ReactNode }) {
  useScrollReveal();
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
