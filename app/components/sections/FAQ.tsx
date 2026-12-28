"use client";
import { useRef } from "react";
import { motion } from "framer-motion";
import { useParallax } from "../../hooks/useParallax";
import { faq, version } from "../../server";
import { Accordion } from "../ui/Accordion";

const BOOK_NUDGE: Keyframe[] = [
  { scale: 1, rotate: "0deg" },
  { scale: 1.04, rotate: "-2deg", offset: 0.36 },
  { scale: 1, rotate: "0deg" },
];

const BOOK_NUDGE_OPTIONS: KeyframeAnimationOptions = {
  duration: 480,
  easing: "ease-in-out",
};

export function FAQ() {
  const bookRef = useRef<HTMLDivElement>(null);
  const { x, y, handlers, reduce } = useParallax(26, 18, 110, 18);

  function nudgeBook() {
    if (reduce) return;
    bookRef.current?.animate(BOOK_NUDGE, BOOK_NUDGE_OPTIONS);
  }

  return (
    <section id="faq" aria-labelledby="faq-title" {...handlers}>
      <div className="faqIntro">
        <h2 data-reveal="" id="faq-title">
          Частые вопросы
        </h2>
        <div className="faqArt" ref={bookRef}>
          <motion.img
            className="faqBook"
            src="/lore-book.webp"
            width={1254}
            height={1254}
            alt=""
            loading="lazy"
            draggable={false}
            style={{ x, y }}
            initial={{ opacity: 0, scale: 0.88, rotate: -6 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          />
          <span className="faqVersion">
            <img src="/item0.webp" alt="" loading="lazy" />
            Java {version}
          </span>
        </div>
      </div>
      <Accordion items={faq} onOpen={nudgeBook} />
    </section>
  );
}
