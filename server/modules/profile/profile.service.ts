import "server-only";
import { getDatabase } from "../../core/db";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import { dateInMoscow } from "../../core/time";
import { getActivityService } from "../activity/activity.service";
import type { GoalProgress } from "../activity/activity.service";
import { UserRepository } from "../auth/user.repository";
import type { UserRow } from "../auth/auth.types";

export type PublicPlayerDto = {
  player: string;
  achievements: GoalProgress[];
  createdAt: string;
  isSponsor: boolean;
};

/** Публичный профиль игрока: только игровые данные, без Discord и описания. */
export class ProfileService {
  constructor(private readonly users: UserRepository) {}

  private sponsorActive(user: UserRow): boolean {
    if (user.is_sponsor === 1) return true;
    const subscription = this.users.findSubscription(user.id);
    return Boolean(subscription && subscription.expires_at > Date.now() / 1000);
  }

  publicPlayer(player: string): PublicPlayerDto {
    const rows = this.users.findPublicPlayersByNickname(player);
    if (rows.length !== 1) {
      throw new HttpError(404, "Профиль не найден");
    }
    const [row] = rows;
    const activity = getActivityService();
    return {
      player: row.link_player,
      achievements: activity.earnedGoalsFor(row.discord_id, row.link_player),
      createdAt: dateInMoscow(row.created_at),
      isSponsor: this.sponsorActive(row),
    };
  }
}

export function getProfileService(): ProfileService {
  return singleton(
    "service:profile",
    () => new ProfileService(new UserRepository(getDatabase())),
  );
}
