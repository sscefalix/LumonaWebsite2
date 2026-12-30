import type { BankCardKind } from "./types";

export const BANK_CARD_KINDS: readonly BankCardKind[] = [
  "diamond",
  "emerald",
  "gold",
  "netherite",
  "creeper",
  "snow",
  "amethyst",
  "redstone",
  "lapis",
  "copper",
  "quartz",
  "echo",
];

export const BANK_CARD_LABELS: Record<BankCardKind, string> = {
  diamond: "Алмазная",
  emerald: "Изумрудная",
  gold: "Золотая",
  netherite: "Незеритовая",
  creeper: "Крипер",
  snow: "Снежная",
  amethyst: "Аметистовая",
  redstone: "Редстоуновая",
  lapis: "Лазуритовая",
  copper: "Медная",
  quartz: "Кварцевая",
  echo: "Эхо",
};

export const BANK_CARD_COLORS: Record<BankCardKind, string> = {
  diamond: "#48d6e8",
  emerald: "#2fcf72",
  gold: "#f2b233",
  netherite: "#4a3f45",
  creeper: "#5ecb55",
  snow: "#b9d7ef",
  amethyst: "#9a6be0",
  redstone: "#d94b3f",
  lapis: "#3f66c9",
  copper: "#c7794b",
  quartz: "#e9dfd1",
  echo: "#2c3548",
};

export const SPONSOR_CARD_KINDS: ReadonlySet<BankCardKind> = new Set([
  "diamond",
  "netherite",
  "amethyst",
  "echo",
]);

export const CARD_LIMIT = 4;
