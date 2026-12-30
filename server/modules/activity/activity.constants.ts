export const MAX_GAP_SECONDS = 45;

export type GoalMetric = "minutes" | "days" | "streak";

export type GoalDefinition = {
  id: string;
  name: string;
  metric: GoalMetric;
  target: number;
};

export const GOALS: readonly GoalDefinition[] = [
  { id: "home", name: "Первый вход", metric: "days", target: 1 },
  { id: "footprints", name: "Знакомые тропы", metric: "days", target: 7 },
  { id: "heart", name: "Как дома", metric: "days", target: 30 },
  { id: "shield", name: "Старожил", metric: "days", target: 100 },
  { id: "clock", name: "Первый час", metric: "minutes", target: 60 },
  {
    id: "lantern",
    name: "Искатель приключений",
    metric: "minutes",
    target: 600,
  },
  {
    id: "hammer",
    name: "Мастер своего дела",
    metric: "minutes",
    target: 3000,
  },
  { id: "gem", name: "Легенда Lumona", metric: "minutes", target: 6000 },
  { id: "spark", name: "Три дня подряд", metric: "streak", target: 3 },
  { id: "calendar", name: "Без выходных", metric: "streak", target: 7 },
  { id: "star", name: "Марафонец", metric: "streak", target: 30 },
];
