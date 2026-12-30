export const STAFF_ROLES = [
  { key: "administration", label: "Администрация" },
  { key: "moderators", label: "Модераторы" },
  { key: "developers", label: "Разработчики" },
  { key: "helpers", label: "Помощники" },
] as const;

export type StaffRoleKey = (typeof STAFF_ROLES)[number]["key"];

export const STAFF_ROLE_KEYS: ReadonlySet<string> = new Set(
  STAFF_ROLES.map((role) => role.key),
);

export type StarterArticle = {
  id: string;
  revision: number;
  published: boolean;
  title: string;
  category: string;
  summary: string;
  sections: { heading: string; text: string }[];
};

export const STARTER_ARTICLES: readonly StarterArticle[] = [
  {
    id: "kak-vstupit",
    revision: 2,
    published: true,
    title: "Как вступить в Lumona",
    category: "Вступление",
    summary: "Вход через Discord и привязка Minecraft.",
    sections: [
      {
        heading: "Войди через Discord",
        text: "Открой личный кабинет на сайте и подтверди вход через Discord.",
      },
      {
        heading: "Привяжи Minecraft",
        text: "Подключись к Lumona в Minecraft. Введи код с экрана отключения на странице привязки и снова зайди на сервер.",
      },
    ],
  },
  {
    id: "pervye-shagi",
    revision: 1,
    published: true,
    title: "Первые шаги в мире",
    category: "Мир Lumona",
    summary: "Идеи для первого вечера на сервере.",
    sections: [
      {
        heading: "Найди место для дома",
        text: "Оглянись, отметь дорогу обратно и выбери, где тебе хочется поселиться. Если рядом кто-то уже строится, познакомься с соседями.",
      },
      {
        heading: "Исследуйте мир вместе",
        text: "Позови друзей на прогулку или придумайте небольшую общую постройку. Даже короткая дорога между домами может стать первым совместным проектом.",
      },
    ],
  },
];
