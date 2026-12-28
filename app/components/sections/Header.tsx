"use client";
import { motifs } from "../ui/PixelBackdrop";
import { Nav } from "../ui/Navigation";
import { Logo } from "../ui/Logo";
import { AccountAction } from "../ui/AccountAction";
import { demoSkin } from "../../server";
import { Social } from "../ui/Social";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ThemeToggle } from "../ui/ThemeToggle";
import { useSectionNavigation } from "../../hooks/useSectionNavigation";

const BAR_SHAPES = ["gem", "shards", "pick"] as const;
const DESKTOP_QUERY = "(min-width: 951px)";

export function Header({ signedIn }: { signedIn: boolean }) {
  const { active } = useSectionNavigation();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      triggerRef.current?.focus();
    }

    function onOutside(event: Event) {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function close() {
      setMenuOpen(false);
    }

    const desktop = window.matchMedia(DESKTOP_QUERY);
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", close);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", close);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
          setMenuOpen(false);
        }
      }}
    >
      <div className="bar">
        {BAR_SHAPES.map((shape) => (
          <span
            key={shape}
            className={`barPixel barPixel-${shape}`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 12 12">
              <path d={motifs[shape]} fillRule="evenodd" />
            </svg>
          </span>
        ))}
        <Logo />
        <Nav active={active} />
        <div className="actions">
          <ThemeToggle />
          <Social />
          <AccountAction skin={signedIn ? demoSkin : undefined} />
          <button
            ref={triggerRef}
            aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
            aria-controls={menuOpen ? "mobile-navigation" : undefined}
            className="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            className="mobileNav"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <Nav active={active} />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
