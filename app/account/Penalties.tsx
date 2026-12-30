"use client";
import { useAccountResource } from "./AccountData";
import { Skeleton } from "../components/ui/Skeleton";
import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  RotateCw,
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
  MessageSquareOff,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { PunishmentInfo, WarningInfo } from "../lib/types";

import { formatDateTime } from "../lib/format";
import "./penalties.css";

type Entry = PunishmentInfo | WarningInfo;

function entryId(entry: Entry): number | null {
  return "id" in entry && typeof entry.id === "number" ? entry.id : null;
}

function RecordCard({
  entry,
  kind,
  now,
  player,
}: {
  entry: Entry;
  kind: string;
  now: number;
  player: string;
}) {
  const [open, toggle] = useState(false);
  const [copied, mark] = useState(false);
  const [fallback, manual] = useState(false);
  const end = entry.expires && entry.expires > 0 ? entry.expires : null;
  const expired = Boolean(end && end <= now);
  const server = entry.server === "*" ? "Все серверы" : entry.server;
  const period = end ? formatDateTime(end) : "Бессрочно";
  const progress =
    end && end > entry.created
      ? Math.max(
          0,
          Math.min(100, ((now - entry.created) / (end - entry.created)) * 100),
        )
      : null;
  const id = entryId(entry);
  const message = [
    player,
    kind + (id !== null ? ` №${id}` : ""),
    entry.reason,
    server,
    entry.moderator,
    `${formatDateTime(entry.created)} — ${period}`,
  ].join(" · ");

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => mark(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      mark(true);
    } catch {
      manual(true);
    }
  }

  return (
    <article className="modRecord" data-kind={kind}>
      <button
        type="button"
        className="modLine"
        aria-expanded={open}
        onClick={() => toggle((value) => !value)}
      >
        <span className="modBadge">
          <PixelIcon label={kind} />
        </span>
        <span className="modReason">
          <small>
            {kind}
            {id !== null ? ` №${id}` : ""}
          </small>
          <strong>{entry.reason || "Причина не указана"}</strong>
        </span>
        <span className="modTerm" data-expired={expired}>
          <span>
            {expired ? "Срок истёк" : end ? "Действует до" : "Без срока"}
          </span>
          {end && <time dateTime={new Date(end).toISOString()}>{period}</time>}
        </span>
        <ChevronDown aria-hidden className="modArrow" strokeWidth={2.6} />
      </button>
      <div className="modFold" data-open={open} inert={!open}>
        <div>
          <div className="modDetails">
            <dl>
              {[
                ["Модератор", entry.moderator || "—"],
                ["Сервер", server],
                ["Выдано", formatDateTime(entry.created)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>
                    <PixelIcon label={label} />
                    {label}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {progress !== null && (
              <div className="modProgress" aria-hidden>
                <i style={{ width: `${progress}%` }} />
              </div>
            )}
            <button type="button" onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Скопировано" : "Скопировать детали"}
            </button>
            {fallback && (
              <textarea
                readOnly
                aria-label="Данные наказания"
                value={message}
                onFocus={(event) => event.target.select()}
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function Penalties() {
  const {
    data,
    loading,
    error,
    reload: load,
  } = useAccountResource((r) => r.punishments);
  const [filter, choose] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const reduce = useReducedMotion();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const records = data
    ? [
        ...(data.banned && data.ban
          ? [{ entry: data.ban, kind: "Блокировка" }]
          : []),
        ...(data.muted && data.mute ? [{ entry: data.mute, kind: "Мут" }] : []),
        ...data.warnings.map((entry) => ({ entry, kind: "Предупреждение" })),
      ].sort((a, b) => b.entry.created - a.entry.created)
    : [];
  const types = ["", "Блокировка", "Мут", "Предупреждение"];
  const groups = types.map((type) =>
    records.filter((record) => !type || type === record.kind),
  );
  const visible = groups[filter] ?? [];

  return (
    <div className="modPage">
      <div className="accountRow">
        <h1>Наказания</h1>
        <button
          type="button"
          className="refreshButton"
          aria-label="Обновить наказания"
          disabled={loading}
          onClick={() => load()}
        >
          <RotateCw size={18} />
        </button>
      </div>
      {error && (
        <p className="modError" role="alert">
          {data ? "Не удалось обновить список. Показаны прошлые данные. " : ""}
          {error}{" "}
          <button type="button" disabled={loading} onClick={() => load()}>
            Повторить
          </button>
        </p>
      )}
      {(data || loading) && (
        <div aria-busy={loading}>
          {(data?.banned || data?.muted) && (
            <section className="modStates" aria-label="Активные ограничения">
              {data.banned && (
                <strong className="modState">
                  <LockKeyhole aria-hidden size={18} />
                  Вход в игру заблокирован
                </strong>
              )}
              {data.muted && (
                <strong className="modState">
                  <MessageSquareOff aria-hidden size={18} />
                  Чат отключён
                </strong>
              )}
            </section>
          )}
          <section className="modLog" aria-label="История наказаний">
            <div className="modTools">
              <h2>История</h2>
              <div
                className="modFilters"
                role="group"
                aria-label="Тип наказания"
              >
                {["Все", "Баны", "Муты", "Предупреждения"].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    disabled={!data}
                    aria-pressed={filter === i}
                    onClick={() => choose(i)}
                  >
                    {label}
                    {data ? (
                      <span>{groups[i].length}</span>
                    ) : (
                      <Skeleton width={20} height={20} />
                    )}
                  </button>
                ))}
              </div>
            </div>
            {!data ? (
              <div role="status" aria-label="Загрузка наказаний">
                {[60, 42].map((width) => (
                  <div key={width} className="modRecord">
                    <div className="modLine">
                      <Skeleton height={48} radius={14} />
                      <div className="modReason">
                        <Skeleton width="min(120px,80%)" height={14} />
                        <Skeleton width={width + "%"} height={23} />
                      </div>
                      <div className="modTerm">
                        <Skeleton width={83} height={14} />
                        <Skeleton width={134} height={16} />
                      </div>
                      <Skeleton height={32} radius={10} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  className="modRows"
                  key={filter}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{
                    duration: reduce ? 0 : 0.22,
                    ease: "easeInOut",
                  }}
                >
                  {visible.map((record, index) => (
                    <RecordCard
                      key={`${record.kind}-${entryId(record.entry) ?? index}`}
                      entry={record.entry}
                      kind={record.kind}
                      player={data.player}
                      now={now}
                    />
                  ))}
                  {!visible.length && (
                    <p role="status">
                      {data.banned || data.muted ? (
                        <ShieldAlert aria-hidden />
                      ) : (
                        <ShieldCheck aria-hidden />
                      )}
                      {[
                        "Записей пока нет",
                        "Активных банов нет",
                        "Активных мутов нет",
                        "Предупреждений нет",
                      ][filter] ?? "Записей пока нет"}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function PixelIcon({ label }: { label: string }) {
  const icons: Record<string, string[]> = {
    Предупреждение: [
      "#ff976c",
      "M5 1h6v1h3v8h-2v2h-2v2H9v1H7v-1H5v-2H3v-2H2V2h3Z",
      "#873c28",
      "M7 4h2v5H7zm0 6h2v2H7z",
    ],
    Блокировка: [
      "#f77575",
      "M4 1h8v2h2v2h1v6h-1v2h-2v2H4v-2H2v-2H1V5h1V3h2Z",
      "#782640",
      "M3 7h10v2H3z",
    ],
    Мут: [
      "#aba1ff",
      "M1 2h14v10h-3v3h-2v-2H8v-1H1Z",
      "#504299",
      "M4 5h8v2H4zm0 3h5v2H4z",
    ],
    Сервер: [
      "#95abc8",
      "M1 2h14v5H1zm0 7h14v5H1z",
      "#425267",
      "M3 4h7v2H3zm0 7h7v2H3z",
    ],
    Выдано: [
      "#8ad6ff",
      "M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2z",
      "#285785",
      "M7 3h2v5h3v2H7Z",
    ],
    Модератор: [
      "#ffc599",
      "M3 2h10v10H3z",
      "#784730",
      "M3 1h10v5h-2V4H6v1H5v2H3zm2 6h2v2H5zm4 0h2v2H9z",
    ],
  };
  const [fill, shape, accent, detail] = icons[label] ?? icons.Предупреждение;
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <path fill={fill} d={shape} />
      <path fill={accent} d={detail} />
      <path fill="white" opacity=".55" d="M4 2h7v1H4z" />
      {label === "Модератор" && (
        <path fill="#79c990" d="M1 12h5v1h4v-1h5v3H1z" />
      )}
    </svg>
  );
}
