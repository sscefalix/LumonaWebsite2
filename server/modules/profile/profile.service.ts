import "server-only";
import { getDatabase } from "../../core/db";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import { dateInMoscow } from "../../core/time";
import {
  getActivityService,
  type ActivitySummary,
  type GoalProgress,
} from "../activity/activity.service";
import { UserRepository } from "../auth/user.repository";
import type { UserRow } from "../auth/auth.types";

export type PublicPlayerStats = {
  online: boolean;
  server: string;
  minutes: number;
  days: number;
  bestStreak: number;
  currentStreak: number;
  blocksMined: number;
  blocksPlaced: number;
  deaths: number;
  playerKills: number;
  mobKills: number;
  distanceMeters: number;
  advancements: number;
};

export type PublicPlayerDto = {
  player: string;
  achievements: GoalProgress[];
  createdAt: string;
  isSponsor: boolean;
  stats: PublicPlayerStats | null;
};

function publicStats(summary: ActivitySummary): PublicPlayerStats {
  return {
    online: summary.online,
    server: summary.server,
    minutes: summary.minutes,
    days: summary.days,
    bestStreak: summary.streak,
    currentStreak: summary.currentStreak,
    blocksMined: summary.blocksMined,
    blocksPlaced: summary.blocksPlaced,
    deaths: summary.deaths,
    playerKills: summary.playerKills,
    mobKills: summary.mobKills,
    distanceMeters: summary.distanceMeters,
    advancements: summary.advancements,
  };
}

/** Публичный профиль игрока: только игровые данные, без Discord и описания. */
export class ProfileService {
  constructor(private readonly users: UserRepository) {}

  private sponsorActive(user: UserRow): boolean {
    if (user.is_sponsor === 1) return true;
    const subscription = this.users.findSubscription(user.id);
    return Boolean(subscription && subscription.expires_at > Date.now() / 1000);
  }

  async publicPlayer(player: string): Promise<PublicPlayerDto> {
    const rows = this.users.findPublicPlayersByNickname(player);
    if (rows.length !== 1) {
      throw new HttpError(404, "Профиль не найден");
    }
    const [row] = rows;
    let summary: ActivitySummary | null = null;
    try {
      summary = await getActivityService().summaryFor(row.link_player);
    } catch (error) {
      console.warn(
        `[profile] Не удалось получить статистику ${row.link_player}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
    return {
      player: row.link_player,
      achievements: summary ? summary.goals.filter((goal) => goal.earned) : [],
      createdAt: dateInMoscow(row.created_at),
      isSponsor: this.sponsorActive(row),
      stats: summary ? publicStats(summary) : null,
    };
  }
}

export function getProfileService(): ProfileService {
  return singleton(
    "service:profile",
    () => new ProfileService(new UserRepository(getDatabase())),
  );
}
