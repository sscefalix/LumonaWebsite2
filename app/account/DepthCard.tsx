"use client";
import { motion, useTransform } from "framer-motion";
import { useParallax } from "../hooks/useParallax";
import type { CSSProperties, ReactNode } from "react";

function useDepth() {
  const { handlers, x, y, reduce } = useParallax(13, 10, 145, 20);
  const rotateX = useTransform(y, (v) => -v);
  const rotateY = useTransform(x, (v) => v);
  return {
    handlers,
    style: reduce ? {} : { rotateX, rotateY, transformPerspective: 850 },
    x,
    y,
    reduce,
  };
}

export function DepthCard({
  image,
  children,
  onClick,
}: {
  image: string;
  children: ReactNode;
  onClick: () => void;
}) {
  const { handlers, style, x, y, reduce } = useDepth();
  return (
    <motion.button
      type="button"
      className="depthCard"
      {...handlers}
      style={style}
      onClick={onClick}
      whileTap={reduce ? undefined : { scale: 0.97 }}
    >
      {children}
      <motion.span aria-hidden style={{ x, y, z: 22 }}>
        <img src={`/${image}.webp`} alt="" draggable={false} />
      </motion.span>
    </motion.button>
  );
}

export function CardTilt({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const { handlers, style: tiltStyle } = useDepth();
  return (
    <motion.div
      {...handlers}
      style={{ ...tiltStyle, ...style }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
