"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CloudAlert, CloudOff } from "lucide-react";
import { NumberPopIn } from "./NumberPopIn";
import { Skeleton, SkeletonGroup } from "./Skeleton";
import type { OnlineStatus } from "../../online";

const REFRESH_INTERVAL_MS = 30_000;
const EASE = [0.22, 1, 0.36, 1] as const;
const pluralRules = new Intl.PluralRules("ru");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseStatus(value: unknown): OnlineStatus | null {
  if (!isRecord(value)) return null;
  if (value.state === "offline" || value.state === "unknown") {
    return { state: value.state };
  }
  if (value.state !== "online") return null;

  const { count, capacity, players } = value;
  if (
    typeof count !== "number" ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    !Array.isArray(players) ||
    !players.every((name) => typeof name === "string")
  ) {
    return null;
  }

  return {
    state: "online",
    count,
    capacity:
      typeof capacity === "number" && Number.isFinite(capacity)
        ? capacity
        : null,
    players,
  };
}

function pluralizePlayers(count: number): string {
  const form = pluralRules.select(count);
  if (form === "one") return "игрок";
  if (form === "few") return "игрока";
  return "игроков";
}

function OnlineSkeleton() {
  return (
    <SkeletonGroup className="onlineCard" label="Загрузка онлайна">
      <span className="avatars">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </span>
      <span className="onlineSkeletonText">
        <Skeleton width="6em" height="0.88em" />
        <Skeleton width="7.5em" height="0.66em" />
      </span>
    </SkeletonGroup>
  );
}

function PlayerFace({ name }: { name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="playerFace" tabIndex={0} role="img" aria-label={name}>
      {failed ? (
        name.charAt(0).toUpperCase()
      ) : (
        <img
          alt=""
          onLoad={(event) => event.currentTarget.classList.add("ready")}
          width="44"
          height="44"
          referrerPolicy="no-referrer"
          src={`https://minotar.net/avatar/${name}/48.png`}
          onError={() => setFailed(true)}
        />
      )}
      <span className="playerNick" aria-hidden="true">
        {name}
      </span>
    </span>
  );
}

function PlaceholderFace({ empty }: { empty: boolean }) {
  return (
    <span className="emptyFace" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">
        <path
          d={
            empty
              ? "M3 4h3v3H3zM10 4h3v3h-3zM5 9h6v1h2v3h-2v-2H5v2H3v-3h2z"
              : "M5 2h6v1h2v5h-2v1H9v2H7V8h2V7h1V5H6v2H3V3h2zM7 12h2v2H7z"
          }
        />
      </svg>
    </span>
  );
}

/** Сохраняет позиции уже показанных аватарок, подставляя новых игроков в свободные слоты. */
function preserveSlots(
  previous: OnlineStatus | null,
  next: OnlineStatus,
): OnlineStatus {
  if (previous?.state !== "online" || next.state !== "online") return next;

  const slots = next.players.map((_, index) => previous.players[index]);
  const incoming = next.players.filter((name) => !slots.includes(name));
  let incomingIndex = 0;

  const players = next.players.map((nextName, index) => {
    const previousName = previous.players[index];
    if (previousName !== undefined && next.players.includes(previousName)) {
      return previousName;
    }
    return incoming[incomingIndex++] ?? nextName;
  });

  return { ...next, players };
}

export function OnlineCard() {
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<OnlineStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let fetching = false;

    async function refresh() {
      if (fetching || document.hidden) return;
      fetching = true;
      try {
        const response = await fetch("/api/online", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Online request failed");
        const next = parseStatus(await response.json());
        if (!next) throw new Error("Unexpected online payload");
        if (!controller.signal.aborted) {
          setStatus((previous) => preserveSlots(previous, next));
        }
      } catch {
        if (!controller.signal.aborted) setStatus({ state: "unknown" });
      } finally {
        fetching = false;
      }
    }

    void refresh();
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  const content = status ? (
    <OnlineSummary status={status} />
  ) : (
    <OnlineSkeleton />
  );

  return (
    <div className="onlineLayers">
      <AnimatePresence initial={false}>
        <motion.div
          key={status?.state ?? "loading"}
          initial={reduced ? false : { opacity: 0, y: 4, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{
            opacity: 0,
            y: -3,
            filter: "blur(2px)",
            transition: { duration: reduced ? 0 : 0.17 },
          }}
          transition={{ duration: reduced ? 0 : 0.34, ease: EASE }}
        >
          {content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function OnlineSummary({ status }: { status: OnlineStatus }) {
  const reduced = useReducedMotion();

  if (status.state !== "online") {
    const offline = status.state === "offline";
    const Icon = offline ? CloudOff : CloudAlert;
    return (
      <div className="onlineCard" role="status">
        <span className="statusSymbol">
          <Icon size={22} aria-hidden="true" />
        </span>
        <div className="onlineCopy">
          <strong>{offline ? "Сервер офлайн" : "Онлайн неизвестен"}</strong>
          <small>Проверка каждые 30 секунд</small>
        </div>
      </div>
    );
  }

  const noun = pluralizePlayers(status.count);
  const faces = status.players.length ? status.players : [""];

  return (
    <div className="onlineCard">
      <span className="avatars">
        <AnimatePresence mode="popLayout" initial={false}>
          {faces.map((name, index) => (
            <motion.span
              key={name || (status.count ? "?" : "-")}
              layout={reduced ? false : "position"}
              initial={
                reduced
                  ? false
                  : { opacity: 0, scale: 0.82, filter: "blur(2px)" }
              }
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{
                opacity: 0,
                scale: 0.87,
                pointerEvents: "none",
                transition: { duration: reduced ? 0 : 0.16 },
              }}
              transition={{
                duration: reduced ? 0 : 0.3,
                delay: reduced ? 0 : index * 0.035,
                ease: EASE,
              }}
            >
              {name ? (
                <PlayerFace name={name} />
              ) : (
                <PlaceholderFace empty={status.count === 0} />
              )}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
      <motion.div
        layout={reduced ? false : "position"}
        transition={{ duration: 0.32, ease: EASE }}
        className="onlineCopy"
        role="status"
      >
        <strong>
          <NumberPopIn value={status.count} /> {noun}
        </strong>
        <small>Сейчас онлайн</small>
      </motion.div>
    </div>
  );
}
