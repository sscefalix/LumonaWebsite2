"use client";
import { motion } from "framer-motion";
import { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { links, sectionIds } from "../../content";

const PAGES = [
  { href: "/wiki", label: "Вики" },
  { href: "/staff", label: "Состав" },
  { href: "/shop", label: "Магазин" },
] as const;

export function Nav({ active }: { active?: string }) {
  const glassId = useId();
  const pathname = usePathname();
  const isHome = pathname === "/";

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
      {PAGES.map((page) => {
        const current =
          pathname === page.href || pathname.startsWith(`${page.href}/`);
        return (
          <Link
            key={page.href}
            href={page.href}
            aria-current={current ? "page" : undefined}
          >
            {current && <ActiveGlass id={glassId} />}
            {page.label}
          </Link>
        );
      })}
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
