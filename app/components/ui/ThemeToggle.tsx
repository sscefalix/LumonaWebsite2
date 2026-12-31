"use client";
import { useEffect, useState, type MouseEvent } from "react";
import { Moon, Sun } from "lucide-react";
import { systemThemeQuery, themeKey } from "../../themePreference";

type ThemeChoice = "light" | "night";

function saveTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(themeKey, choice);
  } catch {
    // При отключённом хранилище тема действует до перезагрузки.
  }
}

// Each row keeps the same four vertices so the browser can interpolate the steps.
function pixelWave(x: number, y: number) {
  const size = Math.max(12, Math.round(Math.max(innerWidth, innerHeight) / 68));
  const rows = Math.ceil(innerHeight / size);
  const reach =
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) +
    size;
  return Array.from({ length: 49 }, (_, frame) => {
    const radius = (reach * frame) / 48;
    const left: string[] = [],
      right: string[] = [];
    for (let row = 0; row < rows; row++) {
      const top = row * size;
      const dy = top + size / 2 - y;
      const width =
        size * Math.round(Math.sqrt(Math.max(0, radius ** 2 - dy ** 2)) / size);
      for (const edge of [top, top + size]) {
        left.push(x - width + "px " + edge + "px");
        right.push(x + width + "px " + edge + "px");
      }
    }
    return {
      clipPath: "polygon(" + right.concat(left.reverse()).join(",") + ")",
    };
  });
}

export function ThemeToggle() {
  const [night, setNight] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const system = window.matchMedia(systemThemeQuery);

    function syncTheme() {
      if (!root.dataset.theme) root.classList.toggle("night", system.matches);
      setNight(root.classList.contains("night"));
    }

    syncTheme();
    system.addEventListener("change", syncTheme);
    return () => system.removeEventListener("change", syncTheme);
  }, []);

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    if (root.hasAttribute("data-theme-wave")) return;
    const enabled = !root.classList.contains("night");
    const choice: ThemeChoice = enabled ? "night" : "light";
    function apply() {
      root.classList.toggle("night", enabled);
      root.dataset.theme = choice;
      setNight(enabled);
      saveTheme(choice);
    }

    if (
      !document.startViewTransition ||
      !root.animate ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      apply();
      return;
    }

    const button = event.currentTarget;
    const icon = button.querySelector(
      enabled ? "svg:last-child" : "svg:first-child",
    );
    const rect = (icon ?? button).getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const frames = pixelWave(Math.round(x), Math.round(y));
    root.dataset.themeWave = choice;
    function cleanup() {
      delete root.dataset.themeWave;
    }
    try {
      const transition = document.startViewTransition(apply);
      transition.ready
        .then(() => {
          root.animate(frames, {
            pseudoElement: "::view-transition-new(root)",
            duration: 930,
            easing: "cubic-bezier(.27,.52,.32,1)",
            fill: "both",
          });
        })
        .catch(() => transition.skipTransition());
      transition.finished.then(cleanup, cleanup);
    } catch {
      cleanup();
      apply();
    }
  }

  return (
    <button
      type="button"
      className="themeSwitch"
      role="switch"
      aria-label="Тёмная тема"
      aria-checked={night}
      title={night ? "Включить светлую тему" : "Включить тёмную тему"}
      onClick={toggleTheme}
    >
      <Sun aria-hidden="true" size={17} />
      <Moon aria-hidden="true" size={17} />
    </button>
  );
}
