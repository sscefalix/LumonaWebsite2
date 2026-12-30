"use client";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { Clock3, Swords } from "lucide-react";
import { formatMinutes, formatNumber, pluralizeDays } from "../lib/format";
import type { ActivityGoal, ActivitySummary } from "../lib/types";

function goalTarget(goal: ActivityGoal): string {
  if (goal.metric === "minutes") {
    return `${Math.round(goal.target / 60)} ч на сервере`;
  }
  if (goal.metric === "days") return `${goal.target} активных дней`;
  return `${goal.target} дней подряд`;
}

type ActivityProps = {
  summary: ActivitySummary | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
};

export function Activity({ summary, loading, error, onRetry }: ActivityProps) {
  if (loading && !summary) {
    return <PageSkeleton view="activity" />;
  }

  if (error && !summary) {
    return (
      <section className="accountCard">
        <div className="accountRow">
          <h2>
            <Clock3 />
            Время в игре
          </h2>
        </div>
        <p role="alert">
          {error}{" "}
          <button type="button" onClick={onRetry}>
            Повторить
          </button>
        </p>
      </section>
    );
  }

  if (!summary) return null;
  const earned = summary.goals.filter((goal) => goal.earned).length;

  return (
    <>
      <section className="accountCard">
        <div className="accountRow">
          <h2>
            <Clock3 />
            Время в игре
          </h2>
        </div>
        <div className="hoursTotal" aria-live="polite">
          {formatMinutes(summary.minutes)} <small>на сервере</small>
        </div>
        <div className="accountRow">
          <span>{pluralizeDays(summary.days)} в игре</span>
          <span>Лучшая серия: {pluralizeDays(summary.streak)}</span>
          <span>
            {summary.online
              ? `В сети${summary.server ? ` · ${summary.server}` : ""}`
              : "Не в сети"}
          </span>
        </div>
        <p>
          Точные сессии и игровые счётчики получаются с сервера LumonaStats.
          Активные дни и серии считаются по Москве.
        </p>
      </section>
      <section className="accountCard">
        <div className="accountRow">
          <h2>
            <Swords />
            Игровая статистика
          </h2>
          <small>{summary.player}</small>
        </div>
        <div className="statsGrid">
          <div className="statTile">
            <small>Убито игроков</small>
            <strong>{formatNumber(summary.playerKills)}</strong>
          </div>
          <div className="statTile">
            <small>Смертей</small>
            <strong>{formatNumber(summary.deaths)}</strong>
          </div>
          <div className="statTile">
            <small>Убито мобов</small>
            <strong>{formatNumber(summary.mobKills)}</strong>
          </div>
          <div className="statTile">
            <small>Текущая серия</small>
            <strong>{pluralizeDays(summary.currentStreak)}</strong>
          </div>
          <div className="statTile">
            <small>Сломано блоков</small>
            <strong>{formatNumber(summary.blocksMined)}</strong>
          </div>
          <div className="statTile">
            <small>Поставлено блоков</small>
            <strong>{formatNumber(summary.blocksPlaced)}</strong>
          </div>
          <div className="statTile">
            <small>Пройдено</small>
            <strong>{formatNumber(summary.distanceMeters, 1)} м</strong>
          </div>
          <div className="statTile">
            <small>Достижений</small>
            <strong>{formatNumber(summary.advancements)}</strong>
          </div>
        </div>
      </section>
      <section className="accountCard">
        <div className="accountRow">
          <h2>Достижения</h2>
          <small>
            {earned} из {summary.goals.length}
          </small>
        </div>
        {summary.goals.map((goal) => (
          <div className="goal" key={goal.id}>
            <div>
              <div className="accountRow">
                <strong>{goal.name}</strong>
                <small>{goal.earned ? "Получено" : "В процессе"}</small>
              </div>
              <small>Цель: {goalTarget(goal)}</small>
              <progress
                aria-label={goal.name}
                value={goal.earned ? 1 : 0}
                max={1}
              />
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
