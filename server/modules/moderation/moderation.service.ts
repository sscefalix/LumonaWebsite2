import "server-only";
import { getSettings } from "../../config";
import { singleton } from "../../core/globals";
import { isRecord } from "../../core/validation";
import { LumonaRpcClient, withTimeout } from "../../rpc/lumona-rpc.client";

const MODERATION_NAMESPACE = "LumonaModeration";
const RPC_TOTAL_TIMEOUT_MS = 5000;
const RPC_REPLY_TIMEOUT_MS = 4000;

export type PunishmentDto = {
  name: string;
  uuid: string;
  reason: string;
  moderator: string;
  created: number;
  expires: number;
  permanent: boolean;
  server: string;
};

export type WarningDto = Omit<PunishmentDto, "permanent"> & { id: number };

export type PunishmentsDto = {
  player: string;
  banned: boolean;
  ban: PunishmentDto | null;
  muted: boolean;
  mute: PunishmentDto | null;
  warnings: WarningDto[];
};

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function serverValue(value: unknown): string {
  const server = text(value);
  return server || "*";
}

function parsePunishment(value: unknown): PunishmentDto | null {
  if (!isRecord(value)) return null;
  return {
    name: text(value.name),
    uuid: text(value.uuid),
    reason: text(value.reason),
    moderator: text(value.moderator),
    created: numberValue(value.created),
    expires: numberValue(value.expires, -1),
    permanent: value.permanent === true,
    server: serverValue(value.server),
  };
}

function parseWarning(value: unknown): WarningDto | null {
  if (!isRecord(value)) return null;
  return {
    id: numberValue(value.id),
    name: text(value.name),
    uuid: text(value.uuid),
    reason: text(value.reason),
    moderator: text(value.moderator),
    created: numberValue(value.created),
    expires: numberValue(value.expires, -1),
    server: serverValue(value.server),
  };
}

/** Текущие наказания игрока через RPC плагина LumonaModeration. */
export class ModerationService {
  constructor(private readonly rpc: LumonaRpcClient) {}

  async playerPunishments(player: string): Promise<PunishmentsDto | null> {
    let payload: Record<string, unknown> | null;
    try {
      payload = await withTimeout(
        this.rpc.request(
          "request/punishments",
          { player },
          RPC_REPLY_TIMEOUT_MS,
        ),
        RPC_TOTAL_TIMEOUT_MS,
      );
    } catch (error) {
      console.warn(
        `[moderation] RPC failed for ${player}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
    if (!payload) return null;

    const warnings: WarningDto[] = [];
    if (Array.isArray(payload.warnings)) {
      for (const warning of payload.warnings) {
        const parsed = parseWarning(warning);
        if (parsed) warnings.push(parsed);
      }
    }
    return {
      player: text(payload.player),
      banned: payload.banned === true,
      ban: parsePunishment(payload.ban),
      muted: payload.muted === true,
      mute: parsePunishment(payload.mute),
      warnings,
    };
  }
}

export function getModerationService(): ModerationService {
  return singleton("service:moderation", () => {
    const settings = getSettings();
    return new ModerationService(
      new LumonaRpcClient(
        MODERATION_NAMESPACE,
        settings.redisUrl,
        settings.moderationServername || null,
      ),
    );
  });
}
