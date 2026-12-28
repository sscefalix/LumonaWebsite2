export const themeKey = "lumora-theme";

export const systemThemeQuery = "(prefers-color-scheme: dark)";

export const restoreTheme = `(() => {
  const root = document.documentElement;
  let choice;
  try { choice = localStorage.getItem("${themeKey}"); } catch {}
  const manual = choice === "light" || choice === "night";
  if (manual) root.dataset.theme = choice;
  root.classList.toggle("night", manual ? choice === "night" : window.matchMedia("${systemThemeQuery}").matches);
})();`;
