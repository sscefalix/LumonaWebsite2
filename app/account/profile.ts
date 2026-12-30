export const sections = {
  overview: { href: "/account", title: "Обзор" },
  wardrobe: { href: "/account/wardrobe", title: "Гардероб" },
  statistics: { href: "/account/statistics", title: "Статистика" },
  bank: { href: "/account/bank", title: "Банк" },
  punishments: { href: "/account/punishments", title: "Наказания" },
  pass: { href: "/account/pass", title: "Lumona Pass", image: "lore-book" },
  quests: { href: "/account/quests", title: "Задания", image: "item0" },
  rankings: { href: "/account/rankings", title: "Рейтинги", image: "item2" },
  achievements: {
    href: "/account/achievements",
    title: "Достижения",
    image: "item1",
  },
} as const;
export type Section = keyof typeof sections;
export function sectionFor(segment: string | null): Section {
  return segment && Object.hasOwn(sections, segment)
    ? (segment as Section)
    : "overview";
}
