"use client";
import { Button } from "../components/ui/Button";
import { ScenePanel } from "../components/ui/ScenePanel";
import { RelicCard, XpMeter } from "./SeasonParts";
import {
  dayNumber,
  QUESTS,
  useSeasonProgress,
  type SeasonState,
} from "./season";

const QUEST_IMAGES = ["ice-crystal", "camera", "item0"] as const;

export function Quests({ player }: { player: string }) {
  const { state, update, ready } = useSeasonProgress(player);

  function complete(index: number) {
    if (state.done.includes(index) || state.day !== dayNumber()) return;
    const quest = QUESTS[index];
    const counts = [...state.counts] as SeasonState["counts"];
    const countIndex = ([1, 2, 0] as const)[index];
    counts[countIndex] += ([12, 6, 100] as const)[index];
    const done = [...state.done, index];
    const allDone = done.length === QUESTS.length;
    const streak = allDone
      ? state.last === state.day - 1
        ? state.streak + 1
        : 1
      : state.streak;
    const gained = quest.xp + (allDone ? 25 : 0);
    update({
      counts,
      done,
      streak,
      bestStreak: Math.max(state.bestStreak, streak),
      last: allDone ? state.day : state.last,
      xp: state.xp + gained,
    });
  }

  return (
    <>
      <ScenePanel className="playerScene dailyScene" image="camp">
        <small>Серия дней · {state.streak}</small>
        <h2>Сегодня в Lumona</h2>
        <p>
          Выполнено {state.done.length} из {QUESTS.length} · Бонус за всё +25
          опыта
        </p>
        <XpMeter
          value={state.done.length}
          max={QUESTS.length}
          label="Задания дня"
        />
        <Button href="/account/pass" variant="secondary">
          Lumona Pass · {state.xp} опыта
        </Button>
      </ScenePanel>

      <div className="sectionLead">
        <h2>Задания дня</h2>
        <small>Обновление в полночь</small>
      </div>
      <div className="relicGrid">
        {QUESTS.map((quest, index) => (
          <RelicCard
            key={quest.title}
            image={QUEST_IMAGES[index]}
            index={index}
            variant={state.done.includes(index) ? "taken" : ""}
          >
            <small>+{quest.xp} опыта</small>
            <h2>{quest.title}</h2>
            <p>{quest.task}</p>
            <Button
              disabled={!ready || state.done.includes(index)}
              onClick={() => complete(index)}
            >
              {state.done.includes(index) ? "Засчитано" : "Засчитать"}
            </Button>
          </RelicCard>
        ))}
      </div>
      <small>
        Отметка о выполнении сохраняется в браузере. Задания обновляются по
        местному времени.
      </small>
    </>
  );
}
