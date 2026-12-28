"use client";
import { useEffect, useState } from "react";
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

  function toggleTheme() {
    const root = document.documentElement;
    const enabled = root.classList.toggle("night");
    const choice: ThemeChoice = enabled ? "night" : "light";
    root.dataset.theme = choice;
    setNight(enabled);
    saveTheme(choice);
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
