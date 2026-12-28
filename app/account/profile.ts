export const routes = [
  "/account",
  "/account/wardrobe",
  "/account/statistics",
  "/account/bank",
  "/account/punishments",
] as const;

export const tabs = [
  "Обзор",
  "Гардероб",
  "Статистика",
  "Банк",
  "Наказания",
] as const;

export const covers = ["Снежная ночь", "Закат", "Аметистовая пещера"] as const;

export const avatars = ["Скин", "Блок", "Предмет", "Артефакт"] as const;

export const COVER_IMAGES = ["explorer", "camp", "lantern-hero"] as const;
export const METRIC_IMAGES = ["camera", "lore-book", "item1", "item2"] as const;

export const WEEKS = [
  [2, 1, 3, 0, 2, 4, 3],
  [1, 3, 2, 4, 1, 5, 6],
] as const;

export const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

export type Goal = {
  name: string;
  description: string;
  count: number;
  total: number;
};

export const goals: readonly Goal[] = [
  {
    name: "Первый дом",
    description: "Установить 100 блоков",
    count: 100,
    total: 100,
  },
  {
    name: "Искатель сокровищ",
    description: "Добыть 50 алмазов",
    count: 38,
    total: 50,
  },
  {
    name: "Дальние земли",
    description: "Пройти 100 км",
    count: 64,
    total: 100,
  },
];

export const INITIAL_STATUS = "Строю дом у подножия гор";
export const INITIAL_BALANCE = 915;
