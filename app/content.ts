import { version } from "./server";

export const links = {
  home: "Главная",
  about: "О сервере",
  start: "Как начать",
  faq: "FAQ",
} as const;

export type SectionId = keyof typeof links;

/** Идентификаторы секций в порядке навигации. */
export const sectionIds = Object.keys(links) as SectionId[];

export type Benefit = readonly [title: string, description: string];
export type Step = readonly [title: string, description: string];

export const benefits: readonly Benefit[] = [
  [
    "Ванильное выживание",
    "Построй дом у воды или целый город на склоне горы. Ресурсы добывают в игре, а купить преимущество нельзя.",
  ],
  [
    "Живая экономика",
    "Принеси первую партию алмазов на рынок или открой свою лавку. Цены и условия обмена определяют сами игроки.",
  ],
  [
    "Дружное сообщество",
    "Сегодня вы с соседом строите мост, а завтра собираете весь сервер на открытие новой железной дороги.",
  ],
];

export const steps: readonly Step[] = [
  [
    "Запусти Minecraft",
    `Открой лаунчер и выбери Java Edition ${version}. Для старта хватит обычного клиента без модов.`,
  ],
  [
    "Добавь сервер",
    "В меню «Сетевая игра» нажми «Добавить сервер». Вставь адрес в поле «Адрес сервера» и нажми «Готово».",
  ],
  [
    "Начни свою историю",
    "Выбери Lumona в списке и нажми «Подключиться». Поздоровайся в чате и отправляйся искать место для дома.",
  ],
];
