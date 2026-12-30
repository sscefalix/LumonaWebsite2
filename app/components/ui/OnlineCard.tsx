"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CloudAlert, CloudOff } from "lucide-react";
import { NumberPopIn } from "./NumberPopIn";
import { Skeleton, SkeletonGroup } from "./Skeleton";
import { apiFetch } from "../../lib/api";
import { avatarUrlForPlayer } from "../../lib/format";
import type { OnlinePlayer, ServerOnline } from "../../lib/types";

const REFRESH_INTERVAL_MS = 60_000;
const MAX_PREVIEW_PLAYERS = 3;
const EASE = [0.22, 1, 0.36, 1] as const;
const pluralRules = new Intl.PluralRules("ru");

type OnlineState =
  | { kind: "loading" }
  | { kind: "online"; data: ServerOnline }
  | { kind: "error"; message: string };

function pluralizePlayers(count: number): string {
  const form = pluralRules.select(count);
  if (form === "one") return "игрок";
  if (form === "few") return "игрока";
  return "игроков";
}

/** Сохраняет позиции уже показанных лиц, подставляя новых игроков в свободные слоты. */
function preserveSlots(
  previous: readonly OnlinePlayer[],
  next: readonly OnlinePlayer[],
): OnlinePlayer[] {
  const byNickname = new Map(
    next.map((player) => [player.nickname.toLowerCase(), player]),
  );
  const placed = new Set<string>();
  const slots: (OnlinePlayer | undefined)[] = previous.map((player) => {
    const key = player.nickname.toLowerCase();
    const current = byNickname.get(key);
    if (!current || placed.has(key)) return undefined;
    placed.add(key);
    return current;
  });
  const incoming = next.filter(
    (player) => !placed.has(player.nickname.toLowerCase()),
  );
  let incomingIndex = 0;
  for (let index = 0; index < next.length; index += 1) {
    if (slots[index]) continue;
    slots[index] = incoming[incomingIndex++];
  }
  return slots.filter((player): player is OnlinePlayer => player !== undefined);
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

function PlayerFace({ nickname, skin }: OnlinePlayer) {
  const [textureFailed, setTextureFailed] = useState(false);
  const [headFailed, setHeadFailed] = useState(false);
  const [textureSize, setTextureSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    setTextureFailed(false);
    setHeadFailed(false);
    setTextureSize(null);
  }, [nickname, skin]);

  const useTexture = skin !== "" && !textureFailed;

  return (
    <span className="playerFace" tabIndex={0} role="img" aria-label={nickname}>
      <span className="faceClip">
        {useTexture ? (
          <img
            alt=""
            className={textureSize ? "skinTexture ready" : "skinTexture"}
            decoding="async"
            referrerPolicy="no-referrer"
            src={skin}
            style={
              textureSize
                ? {
                    width: `${(textureSize.width / 8) * 100}%`,
                    height: `${(textureSize.height / 8) * 100}%`,
                    transform: `translate(${(-8 / textureSize.width) * 100}%, ${
                      (-8 / textureSize.height) * 100
                    }%)`,
                  }
                : undefined
            }
            onLoad={(event) => {
              const image = event.currentTarget;
              if (image.naturalWidth < 8 || image.naturalHeight < 8) {
                setTextureFailed(true);
                return;
              }
              setTextureSize({
                width: image.naturalWidth,
                height: image.naturalHeight,
              });
            }}
            onError={() => setTextureFailed(true)}
          />
        ) : headFailed ? (
          <span className="faceFallback" aria-hidden="true">
            {nickname.charAt(0).toUpperCase()}
          </span>
        ) : (
          <img
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            src={avatarUrlForPlayer(nickname)}
            onLoad={(event) => event.currentTarget.classList.add("ready")}
            onError={() => setHeadFailed(true)}
          />
        )}
      </span>
      <span className="playerNick" aria-hidden="true">
        {nickname}
      </span>
    </span>
  );
}

function OnlineSummary({ data }: { data: ServerOnline }) {
  const reduced = useReducedMotion();
  const noun = pluralizePlayers(data.count);

  return (
    <div className="onlineCard">
      <span className="avatars">
        <AnimatePresence mode="popLayout" initial={false}>
          {data.players.length > 0 ? (
            data.players.map((player, index) => (
              <motion.span
                key={player.nickname}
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
                <PlayerFace {...player} />
              </motion.span>
            ))
          ) : (
            <motion.span
              key={data.count === 0 ? "empty" : "unknown"}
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
              transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
            >
              <PlaceholderFace empty={data.count === 0} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <motion.div
        layout={reduced ? false : "position"}
        transition={{ duration: 0.32, ease: EASE }}
        className="onlineCopy"
        role="status"
      >
        <strong>
          <NumberPopIn value={data.count} /> {noun}
        </strong>
        <small>Сейчас онлайн</small>
      </motion.div>
    </div>
  );
}

export function OnlineCard() {
  const reduced = useReducedMotion();
  const [state, setState] = useState<OnlineState>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    let fetching = false;

    async function refresh() {
      if (fetching || document.hidden) return;
      fetching = true;
      try {
        const data = await apiFetch<ServerOnline>("/api/server/online");
        if (!active) return;
        setState((previous) => {
          const previousPlayers =
            previous.kind === "online" ? previous.data.players : [];
          const nextPlayers = data.players.slice(0, MAX_PREVIEW_PLAYERS);
          return {
            kind: "online",
            data: {
              count: data.count,
              max: data.max ?? 0,
              servers: data.servers ?? [],
              players:
                previousPlayers.length > 0
                  ? preserveSlots(previousPlayers, nextPlayers)
                  : nextPlayers,
            },
          };
        });
      } catch (error) {
        if (active) {
          setState({
            kind: "error",
            message:
              error instanceof Error && error.message
                ? error.message
                : "Сервер сейчас недоступен",
          });
        }
      } finally {
        fetching = false;
      }
    }

    void refresh();
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  }, []);

  const content =
    state.kind === "loading" ? (
      <OnlineSkeleton />
    ) : state.kind === "online" ? (
      <OnlineSummary data={state.data} />
    ) : (
      <div className="onlineCard" role="status">
        <span className="statusSymbol">
          {state.message.includes("недоступен") ? (
            <CloudOff size={22} aria-hidden="true" />
          ) : (
            <CloudAlert size={22} aria-hidden="true" />
          )}
        </span>
        <div className="onlineCopy">
          <strong>{state.message}</strong>
          <small>Проверка каждую минуту</small>
        </div>
      </div>
    );

  return (
    <div className="onlineLayers">
      <AnimatePresence initial={false}>
        <motion.div
          key={state.kind}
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
