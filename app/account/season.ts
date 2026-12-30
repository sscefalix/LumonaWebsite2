"use client";
import { useCallback, useEffect, useState } from "react";

export const PASS_REWARDS = [
  "Медная рамка",
  "Лазурный ник",
  "Обложка «Северное сияние»",
  "Золотая рамка",
  "Сияющий ник",
] as const;

export const PASS_IMAGES = [
  "copper-frame",
  "ice-crystal",
  "aurora",
  "gold-frame",
  "starlight",
] as const;

export const PASS_DESCRIPTIONS = [
  "Рамка из меди для аватара в профиле.",
  "Ледяной оттенок для имени игрока.",
  "Анимированная обложка с северным сиянием.",
  "Золотая рамка с изумрудами для аватара.",
  "Золотой ник с мягким мерцанием.",
] as const;

export const QUESTS = [
  {
    title: "Алмазная жила",
    task: "Добудь 12 алмазов",
    image: "item1",
    xp: 60,
  },
  {
    title: "Тропа разведчика",
    task: "Пройди 6 км",
    image: "camera",
    xp: 50,
  },
  {
    title: "Общее дело",
    task: "Установи 100 блоков на спавне",
    image: "item0",
    xp: 40,
  },
] as const;

export type SeasonState = {
  day: number;
  done: number[];
  last: number;
  streak: number;
  bestStreak: number;
  xp: number;
  claimed: number[];
  counts: [number, number, number];
};

const STORAGE_PREFIX = "lumona.progress.v1.";

const DEFAULT_STATE: SeasonState = {
  day: 0,
  done: [],
  last: 0,
  streak: 0,
  bestStreak: 0,
  xp: 70,
  claimed: [],
  counts: [100, 38, 64],
};

export function dayNumber(date = new Date()): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
}

function normalizeState(value: unknown): SeasonState {
  if (typeof value !== "object" || value === null) return DEFAULT_STATE;
  const saved = value as Partial<SeasonState>;
  return {
    ...DEFAULT_STATE,
    ...saved,
    done: Array.isArray(saved.done) ? saved.done : [],
    claimed: Array.isArray(saved.claimed) ? saved.claimed : [],
    counts:
      Array.isArray(saved.counts) && saved.counts.length === 3
        ? (saved.counts.slice(0, 3) as [number, number, number])
        : DEFAULT_STATE.counts,
  };
}

/** Локальный прогресс сезонных наград и ежедневных заданий (как в старом дизайне). */
export function useSeasonProgress(player: string) {
  const storageKey = `${STORAGE_PREFIX}${player}`;
  const [state, setState] = useState<SeasonState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);

  const rollDay = useCallback((current: SeasonState) => {
    const today = dayNumber();
    if (current.day === today) return current;
    return {
      ...current,
      day: today,
      done: [],
      streak: current.last < today - 1 ? 0 : current.streak,
    };
  }, []);

  useEffect(() => {
    let saved: unknown = null;
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    } catch {
      saved = null;
    }
    setState(rollDay(normalizeState(saved)));
    setReady(true);
  }, [rollDay, storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Прогресс останется доступен до перезагрузки страницы.
    }
  }, [ready, state, storageKey]);

  useEffect(() => {
    const check = () => setState((current) => rollDay(current));
    const timer = window.setInterval(check, 15_000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [rollDay]);

  const update = useCallback((patch: Partial<SeasonState>) => {
    setState((current) => ({ ...current, ...patch }));
  }, []);

  return { state, update, ready };
}
