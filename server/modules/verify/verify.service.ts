import { getSettings } from "../../config";
import { getDatabase } from "../../core/db";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import { LumonaRpcClient, withTimeout } from "../../rpc/lumona-rpc.client";
import {
  MinecraftLinkRepository,
  linkToDto,
  type MinecraftLink,
  type MinecraftLinkRow,
} from "./verify.repository";

const VERIFY_NAMESPACE = "LumonaVerify";
const RPC_TOTAL_TIMEOUT_MS = 4000;
const RPC_REPLY_TIMEOUT_MS = 3000;

type VerifyLinkResponse = {
  ok: boolean;
  error: string | null;
  player: string | null;
  discordId: string | null;
};

type VerifyStatusResponse = {
  linked: boolean;
  player: string | null;
  linkedAt: string | null;
  error: string | null;
};

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function parseVerifyStatus(
  payload: Record<string, unknown>,
): VerifyStatusResponse {
  return {
    linked: payload.linked === true,
    player: asString(payload.player),
    linkedAt: asString(payload.linkedAt),
    error: asString(payload.error),
  };
}

function parseVerifyLink(payload: Record<string, unknown>): VerifyLinkResponse {
  return {
    ok: payload.ok === true,
    error: asString(payload.error),
    player: asString(payload.player),
    discordId: asString(payload.discordId),
  };
}

/** Привязка Discord ↔ Minecraft через плагин LumonaVerify. */
export class VerifyService {
  private subscribed = false;

  constructor(
    private readonly links: MinecraftLinkRepository,
    private readonly rpc: LumonaRpcClient,
  ) {}

  private async rpcRequest(
    channel: string,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown> | null> {
    try {
      return await withTimeout(
        this.rpc.request(channel, payload, RPC_REPLY_TIMEOUT_MS),
        RPC_TOTAL_TIMEOUT_MS,
      );
    } catch (error) {
      console.warn(
        `[verify] RPC ${channel} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
  }

  getLink(discordId: string): MinecraftLinkRow | undefined {
    return this.links.findByDiscordId(discordId);
  }

  linkDto(discordId: string): MinecraftLink | null {
    return linkToDto(this.getLink(discordId));
  }

  saveLink(
    discordId: string,
    player: string,
    linkedAt?: string | null,
  ): MinecraftLinkRow {
    const existing = this.getLink(discordId);
    const timestamp =
      linkedAt || existing?.linked_at || new Date().toISOString();
    this.links.save(discordId, player, timestamp);
    return this.getLink(discordId) as MinecraftLinkRow;
  }

  deleteLink(discordId: string): boolean {
    return this.links.delete(discordId);
  }

  private async fetchStatus(
    discordId: string,
  ): Promise<VerifyStatusResponse | null> {
    const payload = await this.rpcRequest("request/verify/status", {
      discordId,
      player: "",
    });
    return payload ? parseVerifyStatus(payload) : null;
  }

  async resolveLinkOnLogin(
    discordId: string,
  ): Promise<MinecraftLinkRow | null> {
    const existing = this.getLink(discordId) ?? null;
    const status = await this.fetchStatus(discordId);
    if (status) {
      if (status.linked) {
        const player = (status.player ?? "").trim();
        if (player) {
          return this.saveLink(discordId, player, status.linkedAt);
        }
        return existing;
      }
      if (!status.error) {
        if (existing) this.deleteLink(discordId);
        return null;
      }
    }
    return existing;
  }

  async submitVerifyCode(
    discordId: string,
    code: string,
  ): Promise<{ linked: true; minecraft: MinecraftLink }> {
    const unavailable = new HttpError(
      503,
      "Сервис привязки сейчас недоступен. Попробуй чуть позже.",
    );
    const payload = await this.rpcRequest("request/verify/link", {
      code,
      discordId,
    });
    if (!payload) throw unavailable;

    const response = parseVerifyLink(payload);
    if (!response.ok) {
      const message =
        (response.error ?? "").trim() ||
        "Не удалось привязать аккаунт. Проверь код и попробуй снова.";
      throw new HttpError(400, message);
    }
    const player = (response.player ?? "").trim();
    if (!player) {
      throw new HttpError(
        502,
        "Сервис привязки вернул неполный ответ. Попробуй ещё раз.",
      );
    }
    const link = this.saveLink(discordId, player);
    return {
      linked: true,
      minecraft: { player: link.player, linkedAt: link.linked_at },
    };
  }

  async startListener(): Promise<void> {
    if (this.subscribed) return;
    this.subscribed = true;
    const handler = (payload: Record<string, unknown>) => {
      const discordId = (asString(payload.discordId) ?? "").trim();
      const player = (asString(payload.player) ?? "").trim();
      if (!discordId || !player) return;
      try {
        this.saveLink(discordId, player);
      } catch (error) {
        console.warn(
          `[verify] Failed to save link event: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    };

    const attempt = async (): Promise<void> => {
      try {
        await this.rpc.subscribe("events/verify/linked", handler);
      } catch (error) {
        console.warn(
          `[verify] Listener unavailable, retrying in 5s: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        const timer = setTimeout(() => {
          void attempt();
        }, 5000);
        timer.unref?.();
      }
    };
    await attempt();
  }

  async close(): Promise<void> {
    await this.rpc.close();
    this.subscribed = false;
  }
}

export function getVerifyService(): VerifyService {
  return singleton("service:verify", () => {
    const settings = getSettings();
    return new VerifyService(
      new MinecraftLinkRepository(getDatabase()),
      new LumonaRpcClient(VERIFY_NAMESPACE, settings.redisUrl, "main"),
    );
  });
}
