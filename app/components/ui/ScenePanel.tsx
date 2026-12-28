"use client";
import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useParallax } from "../../hooks/useParallax";
import { cx } from "../../utils/cx";

const DUST_PARTICLES = [0, 1, 2, 3, 4] as const;

type ScenePanelProps = {
  image: string;
  className: string;
  children: ReactNode;
};

export function ScenePanel({ image, className, children }: ScenePanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { x, y, reduce, handlers } = useParallax(38, 25, 120, 18);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const lift = useTransform(scrollYProgress, [0, 0.5, 1], [52, 0, -38]);

  return (
    <motion.div
      ref={ref}
      className={cx("story", className)}
      data-reveal=""
      {...handlers}
    >
      <div data-reveal="" data-delay="65">
        {children}
      </div>
      <motion.div className="art" style={{ y: reduce ? 0 : lift }} aria-hidden>
        <motion.div
          style={{ x, y }}
          className="layer"
          data-reveal="art"
          data-delay="90"
        >
          <img loading="lazy" src={`/${image}.webp`} alt="" />
          {DUST_PARTICLES.map((particle) => (
            <i key={particle} />
          ))}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
