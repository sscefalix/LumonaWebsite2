"use client";
import { useId } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sections } from "../../account/profile";
import { ActiveGlass } from "./Navigation";

export function AccountMenu({ onSelect }: { onSelect?: () => void }) {
  const path = usePathname();
  const glassId = useId();
  return (
    <motion.div
      layoutScroll
      className={onSelect ? "accountMenu" : "accountMenu tabList"}
      role="group"
      aria-label="Разделы кабинета"
    >
      {Object.values(sections).map((section) => {
        const { title, href } = section;
        const active = path === href;
        return (
          <Link
            key={title}
            href={href}
            scroll={onSelect ? undefined : false}
            onClick={onSelect}
            aria-current={active ? "page" : undefined}
          >
            {active && <ActiveGlass id={glassId} />}
            {!("image" in section) ? (
              <span className="menuItemArt" aria-hidden="true" />
            ) : (
              <img
                className="extraIcon"
                src={`/${section.image}.webp`}
                alt=""
                aria-hidden="true"
              />
            )}
            {title}
          </Link>
        );
      })}
    </motion.div>
  );
}
