"use client";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { Clock3 } from "lucide-react";
import { formatMinutes, pluralizeDays } from "../lib/format";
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
        </div>
        <p>
          Онлайн проверяется каждые 15 секунд. Время примерное, дни считаются по
          Москве с запуска учёта.
        </p>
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
