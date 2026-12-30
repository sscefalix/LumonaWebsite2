"use client";
import { useAccountResource } from "./AccountData";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Crosshair } from "lucide-react";
import { Button } from "../components/ui/Button";
import { NumberPopIn } from "../components/ui/NumberPopIn";

import { skinUrlForPlayer } from "../lib/format";
import type { LeaderboardRow } from "../lib/types";
import { skinStyle } from "../utils/skin";
import { SkinModel } from "./Viewer";
import { Switcher } from "./Relic";

const CATEGORIES = [
  { key: "minutes", label: "Время в игре", unit: "мин" },
  { key: "days", label: "Дни в игре", unit: "дн." },
  { key: "streak", label: "Лучшая серия", unit: "дн." },
] as const;

const CUPS = ["gold-cup", "silver-cup", "bronze-cup"] as const;

function categoryScore(
  row: LeaderboardRow,
  key: (typeof CATEGORIES)[number]["key"],
) {
  if (key === "minutes") return row.minutes;
  if (key === "days") return row.days;
  return row.streak;
}

type RankingsProps = {
  player: string;
};

export function Rankings({ player }: RankingsProps) {
  const {
    data,
    loading,
    error,
    reload: load,
  } = useAccountResource((r) => r.rankings);
  const [category, setCategory] = useState(0);
  const league = useRef<HTMLElement>(null);

  const active = CATEGORIES[category];
  const rows = data ? data[active.key] : [];
  const myRow = rows.find(
    (row) => row.player.toLowerCase() === player.toLowerCase(),
  );
  const score = (row: LeaderboardRow) => categoryScore(row, active.key);
  const unit = active.unit;

  function scrollToMe() {
    const row = league.current?.querySelector<HTMLElement>(
      '.rankRow[data-mine="true"]',
    );
    row?.scrollIntoView({ block: "center" });
    row?.focus({ preventScroll: true });
  }

  if (loading && !data) {
    return <PageSkeleton view="rankings" />;
  }

  if (error && !data) {
    return (
      <section className="gameBox league">
        <p role="alert">
          {error}{" "}
          <Button size="sm" onClick={load}>
            Повторить
          </Button>
        </p>
      </section>
    );
  }

  return (
    <>
      <Switcher
        labels={CATEGORIES.map((item) => item.label)}
        value={category}
        choose={setCategory}
      />

      {rows.length > 0 ? (
        <div className="winners">
          {rows.slice(0, 3).map((row, index) => (
            <div className={`winner prize${index}`} key={row.player}>
              <div className="prizeCard">
                <Link href={`/players/${encodeURIComponent(row.player)}`}>
                  <div className="trophyBackdrop" aria-hidden="true">
                    <img
                      src={`/${CUPS[index]}.webp`}
                      alt=""
                      draggable={false}
                    />
                  </div>
                  <div className="champion" aria-hidden="true">
                    <SkinModel skin={skinUrlForPlayer(row.player)} pose={0} />
                  </div>
                  <span>{index + 1} место</span>
                  <strong>{row.player}</strong>
                  <b>
                    <NumberPopIn value={score(row)} /> {unit}
                  </b>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <section className="gameBox league" ref={league}>
        <div className="sectionLead">
          <h2>Все игроки</h2>
          {myRow ? (
            <Button
              size="sm"
              variant="secondary"
              startIcon={<Crosshair size={16} />}
              onClick={scrollToMe}
            >
              Моё место · №{myRow.rank}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" href="/account/statistics">
              Моя статистика
            </Button>
          )}
        </div>
        {rows.length === 0 ? (
          <p>Пока нет данных для рейтинга.</p>
        ) : (
          rows.map((row) => (
            <Link
              key={row.player}
              href={`/players/${encodeURIComponent(row.player)}`}
              className="rankRow"
              data-mine={
                row.player.toLowerCase() === player.toLowerCase()
                  ? "true"
                  : undefined
              }
            >
              <small>#{row.rank}</small>
              <span
                className="skinHead"
                style={skinStyle(skinUrlForPlayer(row.player))}
              />
              {row.player}
              <b>
                <NumberPopIn value={score(row)} /> {unit}
              </b>
              <ChevronRight size={16} />
            </Link>
          ))
        )}
      </section>
    </>
  );
}
