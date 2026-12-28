export type OnlineStatus =
  | {
      state: "online";
      count: number;
      capacity: number | null;
      players: string[];
    }
  | { state: "offline" | "unknown" };

const NICKNAME_PATTERN = /^[a-zA-Z0-9_]{1,16}$/;
const ZERO_UUID_PATTERN = /^[0-]+$/;
const MAX_PREVIEW_PLAYERS = 3;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Выбирает до `limit` уникальных значений в случайном порядке. */
function pickRandomUnique(values: readonly string[], limit: number): string[] {
  const pool = [...values];
  const picked: string[] = [];
  while (pool.length > 0 && picked.length < limit) {
    const index = Math.floor(Math.random() * pool.length);
    const [value] = pool.splice(index, 1);
    if (value !== undefined) picked.push(value);
  }
  return picked;
}

/** Преобразует ответ mcstatus.io в безопасное для клиента состояние онлайна. */
export function sampleOnline(data: unknown): OnlineStatus {
  if (!isRecord(data)) return { state: "unknown" };
  if (data.online === false) return { state: "offline" };

  const players = isRecord(data.players) ? data.players : undefined;
  const count = players?.online;
  if (data.online !== true || !isNonNegativeInteger(count)) {
    return { state: "unknown" };
  }

  const names = new Map<string, string>();
  if (count > 0 && Array.isArray(players?.list)) {
    for (const player of players.list) {
      if (!isRecord(player)) continue;
      const name = player.name_clean;
      const uuid = player.uuid;
      if (typeof name !== "string" || !NICKNAME_PATTERN.test(name)) continue;
      if (
        typeof uuid === "string" &&
        uuid !== "" &&
        ZERO_UUID_PATTERN.test(uuid)
      ) {
        continue;
      }
      names.set(name.toLowerCase(), name);
    }
  }

  const preview = pickRandomUnique(
    Array.from(names.values()),
    Math.min(count, MAX_PREVIEW_PLAYERS),
  );
  const max = players?.max;
  const capacity =
    isNonNegativeInteger(max) && max > 0 && max >= count ? max : null;
  return { state: "online", count, capacity, players: preview };
}
