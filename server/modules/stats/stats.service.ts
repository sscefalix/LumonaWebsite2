import "server-only";
import { getSettings } from "../../config";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import { isRecord } from "../../core/validation";
import { LumonaRpcClient, withTimeout } from "../../rpc/lumona-rpc.client";

const STATS_NAMESPACE = "LumonaStats";
const ONLINE_CACHE_TTL_MS = 30_000;
const LEADERBOARD_CACHE_TTL_MS = 60_000;
const PLAYER_CACHE_TTL_MS = 30_000;
const RPC_TOTAL_TIMEOUT_MS = 4000;
const RPC_REPLY_TIMEOUT_MS = 3000;
const UNAVAILABLE_MESSAGE = "Плагин статистики сейчас недоступен";

export type StatsPlayer = {
  uuid: string;
  player: string;
  server: string;
  online: boolean;
  firstJoin: number;
  lastSeen: number;
  playtimeSeconds: number;
  activeDays: number;
  streak: number;
  bestStreak: number;
  blocksMined: number;
  blocksPlaced: number;
  deaths: number;
  playerKills: number;
  mobKills: number;
  distanceMeters: number;
  advancements: number;
  revision: number;
};

export type StatsOnlinePlayer = {
  uuid: string;
  nickname: string;
  skin: string;
  server: string;
};

export type StatsServerOnline = {
  name: string;
  count: number;
};

export type StatsOnlineSnapshot = {
  count: number;
  max: number;
  players: StatsOnlinePlayer[];
  servers: StatsServerOnline[];
};

export type StatsLeaderboardEntry = {
  rank: number;
  uuid: string;
  player: string;
  value: number;
};

export type StatsLeaderboardPage = {
  metric: string;
  entries: StatsLeaderboardEntry[];
  total: number;
};

type CacheEntry<T> = { data: T; expiresAt: number };

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function parsePlayerStats(value: unknown): StatsPlayer | null {
  if (!isRecord(value)) return null;
  const uuid = text(value.uuid).trim();
  const player = text(value.player).trim();
  if (!uuid && !player) return null;
  const distance = numberValue(value.distanceMeters);
  return {
    uuid,
    player,
    server: text(value.server),
    online: booleanValue(value.online),
    firstJoin: numberValue(value.firstJoin),
    lastSeen: numberValue(value.lastSeen),
    playtimeSeconds: Math.max(0, numberValue(value.playtimeSeconds)),
    activeDays: Math.max(0, Math.trunc(numberValue(value.activeDays))),
    streak: Math.max(0, Math.trunc(numberValue(value.streak))),
    bestStreak: Math.max(0, Math.trunc(numberValue(value.bestStreak))),
    blocksMined: Math.max(0, numberValue(value.blocksMined)),
    blocksPlaced: Math.max(0, numberValue(value.blocksPlaced)),
    deaths: Math.max(0, numberValue(value.deaths)),
    playerKills: Math.max(0, numberValue(value.playerKills)),
    mobKills: Math.max(0, numberValue(value.mobKills)),
    distanceMeters: Math.max(0, distance),
    advancements: Math.max(0, Math.trunc(numberValue(value.advancements))),
    revision: numberValue(value.revision),
  };
}

function parseOnlinePlayer(value: unknown): StatsOnlinePlayer | null {
  if (!isRecord(value)) return null;
  const nickname = text(value.nickname).trim();
  if (!nickname) return null;
  const skin = text(value.skin).trim();
  return {
    uuid: text(value.uuid),
    nickname,
    skin: /^https?:\/\//i.test(skin) ? skin : "",
    server: text(value.server),
  };
}

function parseServerOnline(value: unknown): StatsServerOnline | null {
  if (!isRecord(value)) return null;
  const name = text(value.name).trim();
  if (!name) return null;
  return {
    name,
    count: Math.max(0, Math.trunc(numberValue(value.count))),
  };
}

function parseLeaderboardEntry(value: unknown): StatsLeaderboardEntry | null {
  if (!isRecord(value)) return null;
  const player = text(value.player).trim();
  if (!player) return null;
  return {
    rank: Math.max(1, Math.trunc(numberValue(value.rank, 1))),
    uuid: text(value.uuid),
    player,
    value: numberValue(value.value),
  };
}

/**
 * RPC-клиент плагинов статистики LumonaStats (Paper) и LumonaStatsVelocity.
 * Namespace у обоих плагинов общий — `lumonastats`; сервер берётся из
 * LUMONA_STATS_SERVERNAME (по умолчанию `velocity`).
 */
export class StatsService {
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  private readonly pending = new Map<string, Promise<unknown>>();

  constructor(private readonly rpc: LumonaRpcClient) {}

  private async rpcCall(
    channel: string,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    let response: Record<string, unknown> | null;
    try {
      response = await withTimeout(
        this.rpc.request(channel, payload, RPC_REPLY_TIMEOUT_MS),
        RPC_TOTAL_TIMEOUT_MS,
      );
    } catch (error) {
      console.warn(
        `[stats] RPC ${channel} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new HttpError(503, UNAVAILABLE_MESSAGE);
    }
    if (!response) {
      console.warn(`[stats] RPC ${channel} returned an empty response`);
      throw new HttpError(503, UNAVAILABLE_MESSAGE);
    }
    const error = text(response.error).trim();
    if (error) {
      console.warn(`[stats] RPC ${channel} error: ${error}`);
      throw new HttpError(503, UNAVAILABLE_MESSAGE);
    }
    return response;
  }

  private async cached<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    const now = performance.now();
    const entry = this.cache.get(key);
    if (entry && now < entry.expiresAt) return entry.data as T;
    const inflight = this.pending.get(key);
    if (inflight) return inflight as Promise<T>;
    const request = loader()
      .then((data) => {
        this.cache.set(key, { data, expiresAt: performance.now() + ttlMs });
        return data;
      })
      .finally(() => {
        this.pending.delete(key);
      });
    this.pending.set(key, request);
    return request;
  }

  /** Текущий онлайн прокси и список игроков со скинами. */
  async online(): Promise<StatsOnlineSnapshot> {
    return this.cached("online", ONLINE_CACHE_TTL_MS, async () => {
      const payload = await this.rpcCall("request/online", {});
      const players = Array.isArray(payload.players)
        ? payload.players
            .map(parseOnlinePlayer)
            .filter((player): player is StatsOnlinePlayer => player !== null)
        : [];
      const servers = Array.isArray(payload.servers)
        ? payload.servers
            .map(parseServerOnline)
            .filter((server): server is StatsServerOnline => server !== null)
        : [];
      const count = Math.max(
        0,
        Math.trunc(numberValue(payload.count, players.length)),
      );
      return {
        count,
        max: Math.max(0, Math.trunc(numberValue(payload.max))),
        players,
        servers,
      };
    });
  }

  /** Статистика одного игрока по нику или UUID; null — игрок ещё не найден. */
  async player(player: string): Promise<StatsPlayer | null> {
    const query = player.trim();
    if (!query) return null;
    return this.cached(
      `player:${query.toLowerCase()}`,
      PLAYER_CACHE_TTL_MS,
      async () => {
        const payload = await this.rpcCall("request/stats/player", {
          player: query,
        });
        if (payload.found !== true) return null;
        const stats = parsePlayerStats(payload.stats);
        if (!stats) {
          console.warn("[stats] RPC request/stats/player returned invalid stats");
          throw new HttpError(503, UNAVAILABLE_MESSAGE);
        }
        return stats;
      },
    );
  }

  /** Страница лидерборда по канонической метрике плагина. */
  async leaderboard(
    metric: string,
    limit = 10,
    offset = 0,
  ): Promise<StatsLeaderboardPage> {
    const safeMetric = metric.trim().toLowerCase();
    const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
    const safeOffset = Math.max(0, Math.trunc(offset));
    return this.cached(
      `leaderboard:${safeMetric}:${safeLimit}:${safeOffset}`,
      LEADERBOARD_CACHE_TTL_MS,
      async () => {
        const payload = await this.rpcCall("request/stats/leaderboard", {
          metric: safeMetric,
          limit: safeLimit,
          offset: safeOffset,
        });
        const entries = Array.isArray(payload.entries)
          ? payload.entries
              .map(parseLeaderboardEntry)
              .filter(
                (entry): entry is StatsLeaderboardEntry => entry !== null,
              )
          : [];
        return {
          metric: text(payload.metric, safeMetric),
          entries,
          total: Math.max(0, Math.trunc(numberValue(payload.total))),
        };
      },
    );
  }
}

export function getStatsService(): StatsService {
  return singleton("service:stats", () => {
    const settings = getSettings();
    return new StatsService(
      new LumonaRpcClient(
        STATS_NAMESPACE,
        settings.redisUrl,
        settings.statsServername || null,
      ),
    );
  });
}
