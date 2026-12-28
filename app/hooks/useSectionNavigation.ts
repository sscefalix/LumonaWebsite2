"use client";
import { useEffect, useState } from "react";
import { sectionIds } from "../content";

export function useSectionNavigation() {
  const [active, setActive] = useState("home");

  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    let frame = 0;

    function measure() {
      frame = 0;
      const threshold = Math.max(145, window.innerHeight * 0.32);
      let next = "home";
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= threshold) {
          next = section.id;
        }
      }
      setActive((previous) => (previous === next ? previous : next));
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return { active };
}
