export const ip = "play.lumona.world";
export const version = "26.3";
export const type = "Ванильный SMP";

// Укажите полные адреса сообществ перед публикацией
export const socials = { Discord: "", Telegram: "", VK: "" };
export type SocialName = keyof typeof socials;

// Для гостя передайте undefined вместо пути к скину.
export const demoSkin: string | undefined = "/demo-skin.png";
export const accountUrl = "/account";

export type FaqItem = readonly [question: string, answer: string];

export const faq: readonly FaqItem[] = [
  [
    "Как попасть на сервер?",
    `Открой «Сетевая игра», выбери «Добавить сервер» и введи ${ip}. Сохрани адрес и подключись.`,
  ],
  [
    "Какая версия Minecraft нужна?",
    `Выбери Java Edition ${version} в лаунчере.`,
  ],
  [
    "Можно ли играть с друзьями?",
    `Да. Передай друзьям адрес ${ip} и договорись о встрече на спавне.`,
  ],
  [
    "Есть ли обязательные моды?",
    "Для входа достаточно обычного клиента Minecraft Java Edition.",
  ],
  [
    "Как часто происходят вайпы?",
    "Фиксированного расписания нет. О смене мира предупреждаем заранее в Discord.",
  ],
  [
    "Есть ли донат?",
    "Поддержка сервера добровольная и не даёт преимуществ в игре.",
  ],
  [
    "Где можно ознакомиться с правилами?",
    "Правила сообщества собраны в канале «Правила» нашего Discord.",
  ],
];
