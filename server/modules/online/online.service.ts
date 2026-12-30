import "server-only";
import { getSettings } from "../../config";
import { singleton } from "../../core/globals";
import { isRecord } from "../../core/validation";
import { LumonaRpcClient, withTimeout } from "../../rpc/lumona-rpc.client";
import {
  getActivityService,
  type ActivityService,
} from "../activity/activity.service";

const ONLINE_SERVERNAME = "velocity";
const ONLINE_CACHE_TTL_MS = 60_000;
const ACTIVITY_POLL_INTERVAL_MS = 15_000;
const RPC_TOTAL_TIMEOUT_MS = 3000;
const RPC_REPLY_TIMEOUT_MS = 2500;

export type OnlinePlayer = {
  nickname: string;
  skin: string;
};

export type OnlineSnapshot = {
  count: number;
  players: OnlinePlayer[];
};

type CacheEntry = { data: OnlineSnapshot | null; expiresAt: number };

function parsePlayer(value: unknown): OnlinePlayer | null {
  if (!isRecord(value) || typeof value.nickname !== "string") return null;
  const nickname = value.nickname.trim();
  if (!nickname) return null;
  const skin = typeof value.skin === "string" ? value.skin.trim() : "";
  return {
    nickname,
    skin: /^https?:\/\//i.test(skin) ? skin : "",
  };
}

/** Онлайн сервера через Velocity RPC: кэш на минуту и фоновый трекер активности. */
export class OnlineService {
  private cache: CacheEntry | null = null;
  private pending: Promise<OnlineSnapshot | null> | null = null;
  private tracker: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly activity: ActivityService,
    private readonly rpc: LumonaRpcClient,
  ) {}

  private async requestOnline(): Promise<OnlineSnapshot> {
    const payload = await withTimeout(
      this.rpc.request("request/online", {}, RPC_REPLY_TIMEOUT_MS),
      RPC_TOTAL_TIMEOUT_MS,
    );
    if (!payload) {
      throw new Error("Пустой или нечитаемый ответ RPC онлайна");
    }
    const count = Number(payload.count);
    if (!Number.isFinite(count) || count < 0) {
      throw new Error("Некорректный ответ RPC онлайна");
    }
    const players = Array.isArray(payload.players)
      ? payload.players
          .map(parsePlayer)
          .filter((player): player is OnlinePlayer => player !== null)
      : [];
    if (players.length > 0) {
      try {
        this.activity.recordOnline(
          players.map((player) => player.nickname),
          Math.floor(Date.now() / 1000),
        );
      } catch (error) {
        console.error("Не удалось записать игровую активность:", error);
      }
    }
    return {
      count: Math.trunc(count),
      players,
    };
  }

  private async refresh(force: boolean): Promise<OnlineSnapshot | null> {
    const now = performance.now();
    if (!force && this.cache && now < this.cache.expiresAt) {
      return this.cache.data;
    }
    if (this.pending) return this.pending;

    this.pending = (async () => {
      try {
        const data = await this.requestOnline();
        this.cache = {
          data,
          expiresAt: performance.now() + ONLINE_CACHE_TTL_MS,
        };
        return data;
      } catch (error) {
        console.warn(
          `[online] RPC failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        this.cache = {
          data: null,
          expiresAt: performance.now() + ONLINE_CACHE_TTL_MS,
        };
        return null;
      } finally {
        this.pending = null;
      }
    })();
    return this.pending;
  }

  async getOnlineStatus(): Promise<OnlineSnapshot | null> {
    const cached = this.cache;
    if (cached && performance.now() < cached.expiresAt) return cached.data;
    return this.refresh(false);
  }

  /** Фоновый опрос онлайна каждые 15 секунд для учёта времени игроков. */
  startTracker(): void {
    if (this.tracker) return;
    void this.refresh(true);
    this.tracker = setInterval(() => {
      void this.refresh(true);
    }, ACTIVITY_POLL_INTERVAL_MS);
  }

  stopTracker(): void {
    if (this.tracker) clearInterval(this.tracker);
    this.tracker = null;
  }

  resetCache(): void {
    this.cache = null;
  }

  async close(): Promise<void> {
    this.stopTracker();
    await this.rpc.close();
  }
}

export function getOnlineService(): OnlineService {
  return singleton("service:online", () => {
    const settings = getSettings();
    return new OnlineService(
      getActivityService(),
      new LumonaRpcClient(null, settings.redisUrl, ONLINE_SERVERNAME),
    );
  });
}
