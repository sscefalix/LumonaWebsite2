"use client";
import { motion } from "framer-motion";
import { useId } from "react";
import { usePathname } from "next/navigation";
import { links, sectionIds } from "../../content";

export function Nav({ active }: { active?: string }) {
  const glassId = useId();
  const isHome = usePathname() === "/";

  return (
    <nav aria-label={active ? "Основная навигация" : "Навигация в подвале"}>
      {sectionIds.map((id) => (
        <a
          key={id}
          href={`${isHome ? "#" : "/#"}${id}`}
          aria-current={isHome && active === id ? "location" : undefined}
        >
          {isHome && active === id && <ActiveGlass id={glassId} />}
          {links[id]}
        </a>
      ))}
    </nav>
  );
}

export function ActiveGlass({ id }: { id: string }) {
  return (
    <motion.span
      aria-hidden="true"
      className="navGlass"
      layoutId={id}
      initial={false}
      transition={{ type: "spring", stiffness: 370, damping: 32 }}
    />
  );
}
