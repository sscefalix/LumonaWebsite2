"use client";
import { Modal } from "../components/ui/Modal";
import { useState } from "react";
import { ArrowRight, Eye, LockKeyhole, Shirt, X } from "lucide-react";
import { Button } from "../components/ui/Button";
import { ScenePanel } from "../components/ui/ScenePanel";
import { RelicCard, XpMeter } from "./SeasonParts";
import {
  PASS_DESCRIPTIONS,
  PASS_IMAGES,
  PASS_REWARDS,
  useSeasonProgress,
} from "./season";

export function LumonaPass({ player }: { player: string }) {
  const { state, update } = useSeasonProgress(player);
  const [burst, setBurst] = useState(-1);
  const [inspected, setInspected] = useState(0);
  const [preview, setPreview] = useState(false);

  const level = Math.min(PASS_REWARDS.length, Math.floor(state.xp / 100));

  function claim(index: number) {
    if (state.claimed.includes(index) || index >= level) return;
    setBurst(index);
    update({ claimed: [...state.claimed, index] });
    setPreview(false);
  }

  function action(index: number) {
    const claimed = state.claimed.includes(index);
    const locked = index >= level;
    if (claimed) {
      return (
        <Button
          size="sm"
          href="/account/wardrobe"
          variant="secondary"
          startIcon={<Shirt size={15} />}
        >
          В гардероб
        </Button>
      );
    }
    return (
      <Button
        size="sm"
        disabled={locked}
        startIcon={locked ? <LockKeyhole size={14} /> : undefined}
        onClick={() => claim(index)}
      >
        {locked ? `${(index + 1) * 100} опыта` : "Забрать"}
      </Button>
    );
  }

  return (
    <>
      <ScenePanel className="playerScene trail" image="aurora">
        <div className="seasonStamp">
          <img src="/pass-ticket.webp" alt="" />
          Сезон 01
        </div>
        <h2>Северная тропа</h2>
        <div className="levelLine">
          <strong>
            Уровень {level} из {PASS_REWARDS.length}
          </strong>
          <span>
            {level === PASS_REWARDS.length
              ? "Пройдено"
              : `${state.xp} / ${(level + 1) * 100} опыта`}
          </span>
        </div>
        <XpMeter
          value={level === PASS_REWARDS.length ? 100 : state.xp % 100}
          max={100}
          label="Прогресс уровня"
        />
        <Button href="/account/quests" endIcon={<ArrowRight size={17} />}>
          К заданиям
        </Button>
      </ScenePanel>

      <div className="sectionLead">
        <h2>Награды сезона</h2>
        <small>
          Получено {state.claimed.length} из {PASS_REWARDS.length}
        </small>
      </div>
      <div className="lootPath">
        {PASS_REWARDS.map((reward, index) => (
          <RelicCard
            key={reward}
            image={PASS_IMAGES[index]}
            index={index}
            variant={`loot ${
              state.claimed.includes(index)
                ? "taken"
                : level > index
                  ? "available"
                  : ""
            }`}
          >
            <button
              type="button"
              className="inspect"
              aria-label={`Посмотреть · ${reward}`}
              onClick={() => {
                setInspected(index);
                setPreview(true);
              }}
            >
              <Eye size={16} />
            </button>
            <small>Уровень {index + 1}</small>
            <strong>{reward}</strong>
            {burst === index && (
              <span className="rewardBurst" role="status">
                <span className="sr-only">Получено · {reward}</span>
                {Array.from({ length: 8 }, (_, spark) => (
                  <i
                    key={spark}
                    aria-hidden="true"
                    style={{ rotate: `${45 * spark}deg` }}
                  />
                ))}
              </span>
            )}
            {action(index)}
          </RelicCard>
        ))}
      </div>

      <Modal
        variant="reward"
        label="Просмотр награды"
        open={preview}
        onClose={() => setPreview(false)}
      >
        <div>
          <button
            type="button"
            className="closeLoot"
            aria-label="Закрыть"
            onClick={() => setPreview(false)}
          >
            <X size={20} />
          </button>
          <img src={`/${PASS_IMAGES[inspected]}.webp`} alt="" />
          <small>Уровень {inspected + 1}</small>
          <h2>{PASS_REWARDS[inspected]}</h2>
          <p>{PASS_DESCRIPTIONS[inspected]}</p>
          {action(inspected)}
        </div>
      </Modal>
    </>
  );
}
