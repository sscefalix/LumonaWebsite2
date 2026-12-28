"use client";
import { useRef } from "react";
import { ChevronRight } from "lucide-react";
import { useParallax } from "../../hooks/useParallax";
import { AnimatePresence, motion } from "framer-motion";

const SWIPE_THRESHOLD = 44;
const SWIPE_DIRECTION_RATIO = 1.5;

type Point = { x: number; y: number };

type StepPreviewProps = {
  current: number;
  total: number;
  onMove: (offset: number) => void;
  image: string;
  caption: string;
};

function isHorizontalSwipe(dx: number, dy: number): boolean {
  return (
    Math.abs(dx) > SWIPE_THRESHOLD &&
    Math.abs(dx) > Math.abs(dy) * SWIPE_DIRECTION_RATIO
  );
}

export function StepPreview({
  current,
  total,
  onMove,
  image,
  caption,
}: StepPreviewProps) {
  const { x, y, handlers, reduce } = useParallax(26, 18, 140, 18);
  const start = useRef<Point | null>(null);
  const swiped = useRef(false);
  const isLast = current === total - 1;

  return (
    <div className={`portal portal${current}`} data-reveal="art" {...handlers}>
      <button
        className="portalAction"
        type="button"
        aria-label={isLast ? "Вернуться к первому шагу" : "Следующий шаг"}
        onPointerDown={(event) => {
          swiped.current = false;
          start.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(event) => {
          const origin = start.current;
          if (!origin) return;
          const dx = event.clientX - origin.x;
          const dy = event.clientY - origin.y;
          start.current = null;
          if (isHorizontalSwipe(dx, dy)) {
            swiped.current = true;
            onMove(dx < 0 ? 1 : -1);
          }
        }}
        onClick={(event) => {
          if (!swiped.current || event.detail === 0) onMove(1);
          swiped.current = false;
        }}
      >
        <ChevronRight size={20} aria-hidden />
      </button>
      <div className="portalGrid" aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="object"
          key={current}
          initial={
            reduce ? false : { opacity: 0, scale: 0.65, y: 40, rotate: -14 }
          }
          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
          exit={
            reduce
              ? {}
              : {
                  opacity: 0,
                  scale: 0.8,
                  y: -32,
                  rotate: 14,
                  transition: { duration: 0.17 },
                }
          }
          transition={{ type: "spring", stiffness: 190, damping: 17 }}
        >
          <motion.div className="stepArt" style={{ x, y }}>
            <img src={image} alt="" draggable={false} />
          </motion.div>
        </motion.div>
      </AnimatePresence>
      <div className="progress" aria-live="polite">
        <motion.span
          key={current}
          initial={reduce ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26 }}
        >
          {caption}
        </motion.span>
      </div>
    </div>
  );
}
