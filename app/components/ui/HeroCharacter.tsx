"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import TiltedCard from "./TiltedCard";

const BURST_ANIMATION = {
  y: [0, -32, 0],
  rotate: [0, 4, 0],
  scale: [1, 1.12, 1],
};
const BURST_TRANSITION = { duration: 0.55 };

export function HeroCharacter() {
  const [burst, setBurst] = useState(0);
  const reduce = useReducedMotion();

  return (
    <TiltedCard
      className="scene"
      containerHeight="100%"
      imageHeight="100%"
      imageWidth="100%"
      scaleOnHover={reduce ? 1 : 1.03}
      rotateAmplitude={reduce ? 0 : 8}
      glare={0}
      shadow={0}
      gyroscope={false}
      floating={!reduce}
      radius="15%"
      showTooltip={false}
      captionText="Подбросить героя"
      intro={false}
      onClick={() => setBurst((value) => value + 1)}
      displayOverlayContent
      overlayDepth={64}
      overlayContent={
        <motion.img
          className="jumper"
          src="/lantern-hero.webp"
          alt="Игрок в полосатом худи прыгает с зелёным фонарём в руке"
          draggable={false}
          key={burst}
          animate={reduce ? {} : BURST_ANIMATION}
          transition={BURST_TRANSITION}
        />
      }
    />
  );
}
