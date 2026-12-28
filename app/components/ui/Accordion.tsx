"use client";
import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const BASE_DELAY_MS = 45;
const MAX_STAGGERED_ITEMS = 3;
const OPEN_DURATION_S = 0.28;

type AccordionProps = {
  items: readonly (readonly [question: string, answer: string])[];
  onOpen?: () => void;
};

export function Accordion({ items, onOpen }: AccordionProps) {
  const reduced = useReducedMotion();
  const prefix = useId();
  const [active, setActive] = useState<number | null>(0);

  function select(index: number) {
    if (active !== index) onOpen?.();
    setActive((current) => (current === index ? null : index));
  }

  return (
    <div className="questions">
      {items.map(([question, answer], index) => {
        const open = active === index;
        return (
          <article
            data-reveal=""
            data-delay={Math.min(index, MAX_STAGGERED_ITEMS) * BASE_DELAY_MS}
            key={question}
            data-open={open}
          >
            <h3>
              <button
                type="button"
                aria-controls={`${prefix}-${index}`}
                aria-expanded={open}
                onClick={() => select(index)}
              >
                {question}
                <Plus aria-hidden="true" />
              </button>
            </h3>
            <motion.div
              id={`${prefix}-${index}`}
              aria-hidden={!open}
              className="overflow-hidden"
              initial={false}
              animate={{
                height: open ? "auto" : 0,
                opacity: open ? 1 : 0,
              }}
              transition={{
                duration: reduced ? 0 : OPEN_DURATION_S,
                ease: "easeInOut",
              }}
            >
              <p>{answer}</p>
            </motion.div>
          </article>
        );
      })}
    </div>
  );
}
