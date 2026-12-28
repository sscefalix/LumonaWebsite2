"use client";
import { useParallax } from "../../hooks/useParallax";
import { Join } from "../ui/JoinButton";
import { CopyIP } from "../ui/CopyButton";
import { OnlineCard } from "../ui/OnlineCard";
import { motion, useTransform } from "framer-motion";
import { HeroCharacter } from "../ui/HeroCharacter";
export function Hero() {
  const { x, y, handlers } = useParallax(24, 16, 90, 20);
  const distantX = useTransform(x, (v) => -v * 0.35);

  return (
    <section id="home" className="welcome" {...handlers}>
      <div className="vista" aria-hidden>
        <motion.img
          src="/alps.webp"
          alt=""
          fetchPriority="high"
          style={{ x: distantX }}
        />
      </div>
      <div className="intro">
        <OnlineCard />
        <h1>
          Один мир.
          <br />
          Тысячи историй.
        </h1>
        <p>
          Строй города, торгуй с соседями и исследуй мир Lumona вместе с
          друзьями.
        </p>
        <div className="buttons">
          <Join />
          <CopyIP />
        </div>
      </div>
      <motion.div className="stage" style={{ x, y }}>
        <HeroCharacter />
      </motion.div>
    </section>
  );
}
