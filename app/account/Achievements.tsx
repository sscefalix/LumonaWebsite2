"use client";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { useState } from "react";
import { Button } from "../components/ui/Button";
import type { ActivityGoal, ActivitySummary } from "../lib/types";
import { RelicCard, XpMeter } from "./SeasonParts";
import { Switcher } from "./Relic";

const GOAL_IMAGES: Record<string, string> = {
  home: "item0",
  footprints: "item1",
  heart: "starlight",
  shield: "lore-book",
  clock: "camera",
  lantern: "fox",
  hammer: "item2",
  gem: "ice-crystal",
  spark: "item0",
  calendar: "camera",
  star: "starlight",
};

function goalValue(goal: ActivityGoal, summary: ActivitySummary): number {
  if (goal.metric === "minutes") return summary.minutes;
  if (goal.metric === "days") return summary.days;
  return summary.streak;
}

function goalDescription(goal: ActivityGoal): string {
  if (goal.metric === "minutes") {
    return `Провести ${Math.round(goal.target / 60)} ч на сервере`;
  }
  if (goal.metric === "days") {
    return `Заходить на сервер ${goal.target} дн.`;
  }
  return `Играть ${goal.target} дн. подряд`;
}

function goalRarity(goal: ActivityGoal): string {
  if (goal.target >= 6000 || (goal.metric === "days" && goal.target >= 100)) {
    return "Секретное";
  }
  if (goal.target >= 3000 || (goal.metric === "days" && goal.target >= 30)) {
    return "Эпическое";
  }
  if (goal.target >= 600 || (goal.metric === "days" && goal.target >= 7)) {
    return "Редкое";
  }
  return "Обычное";
}

type AchievementsProps = {
  summary: ActivitySummary | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
};

export function Achievements({
  summary,
  loading,
  error,
  onRetry,
}: AchievementsProps) {
  const [filter, setFilter] = useState(0);
  const [pinned, setPinned] = useState<string | null>(null);

  if (loading && !summary) {
    return <PageSkeleton view="achievements" />;
  }

  if (error && !summary) {
    return (
      <section className="gameBox">
        <p role="alert">
          {error}{" "}
          <Button size="sm" onClick={onRetry}>
            Повторить
          </Button>
        </p>
      </section>
    );
  }

  if (!summary) return null;
  const goals = summary.goals;
  const earnedCount = goals.filter((goal) => goal.earned).length;

  return (
    <>
      <div className="sectionLead">
        <Switcher
          labels={["Все", "Получены", "В процессе"]}
          value={filter}
          choose={setFilter}
        />
        <small>
          Собрано {earnedCount} из {goals.length}
        </small>
      </div>
      <div className="relicGrid">
        {goals.map((goal, index) => {
          const done = goal.earned;
          if ((filter === 1 && !done) || (filter === 2 && done)) return null;
          const current = Math.min(goal.target, goalValue(goal, summary));
          const selected = pinned === goal.id;
          return (
            <RelicCard
              key={goal.id}
              image={
                GOAL_IMAGES[goal.id] ??
                ["item0", "item1", "camera", "lore-book", "fox"][index % 5]
              }
              index={index}
              variant={selected ? "available" : ""}
            >
              <small>{goalRarity(goal)}</small>
              <h2>{goal.name}</h2>
              <p>{goalDescription(goal)}</p>
              <XpMeter value={current} max={goal.target} label={goal.name} />
              <Button
                size="sm"
                variant={selected ? "secondary" : "primary"}
                disabled={!done}
                onClick={() =>
                  setPinned((value) => (value === goal.id ? null : goal.id))
                }
              >
                {done
                  ? selected
                    ? "Открепить"
                    : "Закрепить"
                  : `${current} / ${goal.target}`}
              </Button>
            </RelicCard>
          );
        })}
      </div>
      {filter === 2 && earnedCount === goals.length && (
        <p>Все достижения сезона собраны.</p>
      )}
    </>
  );
}
