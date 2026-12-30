// Основная палитра. Для смены фирменного градиента начните с этих двух цветов.
const primary = "#70EA3C";
const secondary = "#A5FA85";

// Производные оттенки следуют за основным цветом. Их можно заменить на HEX.
const tint = (amount: number, base = "white") =>
  `color-mix(in srgb, var(--primary) ${amount}%, ${base})`;

const colors = {
  desk: "#eff0f4",
  leaf: "#438834",
  peach: "#885c2a",
  violet: "#7265bd",
  gold: "#ae7212",
  rose: "#ad5163",
  "danger-text": "#c52636",
  primary,
  secondary,
  brand: "linear-gradient(112deg, var(--primary), var(--secondary))",
  "on-brand": "#102209",
  "accent-text": tint(45, "black"),
  "accent-edge": tint(71, "black"),
  "selection-bg": tint(32),
  "selection-text": "#15290e",

  // Светлая тема и нейтральные поверхности
  bg: "#eff0f2",
  paper: "#fff",
  ink: "#131414",
  muted: "#626569",
  soft: "#e1e2df",
  line: "#0002",
  "pixel-ink": "#2833461e",
  "grid-line": "#ffffff07",
  white: "#fff",
  black: "#000",
  shadow: "0 1px 3px #00000008",
  "shadow-light": "#0001",
  "shadow-medium": "#0002",
  "shadow-deep": "#0004",
  "switch-track": "linear-gradient(#bfc4ce, #dfe2e9 65%, #d2d6df)",
  "switch-thumb": "linear-gradient(#c0c6d1, #f8f9fc 38%, #ffffff 62%, #dce0e8)",
  "pearl-edge": "#939bab",
  "pearl-shadow": "#30384c38",
  "switch-icon": "#656978",
  "switch-active": "#262933",
  "nav-glass": "linear-gradient(145deg, #ffffffeb, #ffffff66 54%, #ffffffad)",
  "nav-rim": "#fffffffa",
  "nav-hover": "#15182309",
  "header-highlight": "#ffffff38",
  "header-shadow": "#10172a1a",
  "header-edge": "#10172a09",
  "avatar-outline": "#18203452",
  "avatar-shadow":
    "0 0 0 1px var(--avatar-outline), 0 3px 8px var(--header-shadow)",
  "glass-tint": "#fafbfdac",
  "glass-sheen": "#ffffff88",
  "glass-rim": "#ffffffed",
  "fox-lid": "#321207",
  "fox-iris": "#b95613",
  "fox-pupil": "#1e0e0a",
  "footer-ink": "color-mix(in srgb, var(--ink) 15%, var(--bg))",
  danger: "linear-gradient(115deg, #ba293b, #d33242)",
  "danger-edge": "#921c2a",
  "button-glint": "#fff3",
  "key-light": "#ffffff80",
  "key-pearl": "linear-gradient(#e1e5eb, #f8f9fb 44%, #edeff3)",
  "key-side": "#ffffff40",
  "key-shade": "#00000020",
  "key-base": tint(67, "black"),
  "key-outline": tint(52, "black"),
  "key-neutral": "color-mix(in srgb, var(--paper) 80%, black)",
  "key-neutral-outline": "color-mix(in srgb, var(--paper) 68%, black)",
  "key-dark": "#ffffff24",
  "button-soft-shadow": "#12112014",
  "toolbar-shadow": "#10132214",

  // Первый экран
  "hero-overlay":
    "linear-gradient(90deg, #fffc 0%, #ffffffab 29%, transparent 66%)",
  "hero-mobile": "linear-gradient(transparent 27%, #ffffffed 57%, white 72%)",
  "hero-caption": "#424650",
  "hero-shadow": "#23304835",

  // Иллюстрации и подключение
  "scene-shadow": "#27180424",
  "island-dust": "#ffbd51",
  "market-dust": "#ffe496",
  "friends-dust": "#ff8956",
  "market-glow": "#6c5034",
  "market-bg": "#191818",
  "market-text": "#e2ded9",
  "friends-glow": "#eca86c55",
  "portal-launch": "#343941",
  "portal-server": "#213053",
  "portal-world": "#553c2a",
  "portal-light": "#ffffff32",

  // React Bits и декоративная надпись
  "tc-shadow-color": "rgba(0,0,0,.55)",
  "tc-glare-rgb": "255, 255, 255",
  "tc-rim-color": "rgba(255,255,255,.08)",
  "tc-rim-light": "rgba(255,255,255,.12)",
  "tc-focus": "rgba(255,255,255,.7)",
  "tc-outline": "rgba(0,0,0,.35)",
  "tc-border": "rgba(24,24,27,.08)",
  "tc-shadow": "rgba(0,0,0,.45)",
  "tc-ink": "#18181b",
  "stone-top": "#fffef6",
  "stone-bottom": "#d2dfd8",
  "stone-base": "#354742",
  "stone-mid": "#748980",
  "stone-edge": "#a6b8af",
  "stone-detail": "#456159",
};

type Palette = Record<string, string>;
type ColorToken = keyof typeof colors;

const night: Partial<Record<ColorToken, string>> = {
  desk: "#101219",
  leaf: "#a8ed91",
  peach: "#f5d6ae",
  violet: "#aba6ff",
  gold: "#ffcf60",
  rose: "#eaa0ad",
  "danger-text": "#ff6868",
  bg: "#141519",
  "switch-track": "linear-gradient(#353842, #23252c 45%, #202228)",
  "switch-thumb": "#41444f",
  "switch-icon": "#a7abb7",
  "switch-active": "#fff",
  "glass-tint": "#18191fbb",
  "glass-sheen": "#ffffff18",
  "glass-rim": "#ffffff47",
  "header-shadow": "#00000052",
  "header-edge": "#ffffff0c",
  "avatar-outline": "#ffffff40",
  "nav-glass": "linear-gradient(145deg, #ffffff24, #ffffff0e 54%, #ffffff1a)",
  "nav-rim": "#ffffff47",
  "nav-hover": "#ffffff0b",
  paper: "#222328",
  ink: "#fafafa",
  muted: "#c4c6ce",
  soft: "#303138",
  line: "#fff2",
  "pixel-ink": "#dbe6ff20",
  "accent-text": "var(--secondary)",
  "hero-overlay":
    "linear-gradient(90deg,#11141ef5,#151927d1 33%,transparent 76%)",
  "hero-mobile": "linear-gradient(transparent 20%,#191b24f7 57%,#191b24 70%)",
  "hero-caption": "#e4e6ed",
};

function variables(tokens: Partial<Palette>): string {
  return Object.entries(tokens)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .map(([name, value]) => `--${name}:${value};`)
    .join("\n");
}

export const themeCss = `:root{${variables(colors)}}
:root.night{${variables(night)}}`;
