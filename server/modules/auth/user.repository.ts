import type { Database } from "../../core/db/database";
import type {
  ProfileBioRow,
  SponsorSubscriptionRow,
  UserRow,
} from "./auth.types";

export type PublicPlayerRow = UserRow & { link_player: string };

export class UserRepository {
  constructor(private readonly db: Database) {}

  findById(id: string): UserRow | undefined {
    return this.db.get<UserRow>(
      `SELECT id, discord_id, username, global_name, avatar, is_sponsor, created_at
       FROM users WHERE id = ?`,
      id,
    );
  }

  findByDiscordId(discordId: string): UserRow | undefined {
    return this.db.get<UserRow>(
      `SELECT id, discord_id, username, global_name, avatar, is_sponsor, created_at
       FROM users WHERE discord_id = ?`,
      discordId,
    );
  }

  insert(user: UserRow): void {
    this.db.run(
      `INSERT INTO users (id, discord_id, username, global_name, avatar, is_sponsor, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      user.id,
      user.discord_id,
      user.username,
      user.global_name,
      user.avatar,
      user.is_sponsor,
      user.created_at,
    );
  }

  updateDiscordProfile(
    id: string,
    username: string,
    globalName: string | null,
    avatar: string | null,
  ): void {
    this.db.run(
      "UPDATE users SET username = ?, global_name = ?, avatar = ? WHERE id = ?",
      username,
      globalName,
      avatar,
      id,
    );
  }

  findSubscription(userId: string): SponsorSubscriptionRow | undefined {
    return this.db.get<SponsorSubscriptionRow>(
      "SELECT user_id, expires_at FROM sponsor_subscriptions WHERE user_id = ?",
      userId,
    );
  }

  findBio(userId: string): ProfileBioRow | undefined {
    return this.db.get<ProfileBioRow>(
      "SELECT user_id, description FROM profile_bios WHERE user_id = ?",
      userId,
    );
  }

  upsertBio(userId: string, description: string): void {
    this.db.run(
      `INSERT INTO profile_bios (user_id, description)
       VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET description = excluded.description`,
      userId,
      description,
    );
  }

  findPublicPlayersByNickname(nickname: string): PublicPlayerRow[] {
    return this.db.all<PublicPlayerRow>(
      `SELECT u.id, u.discord_id, u.username, u.global_name, u.avatar,
              u.is_sponsor, u.created_at, ml.player AS link_player
       FROM users u
       JOIN minecraft_links ml ON ml.discord_id = u.discord_id
       WHERE lower(ml.player) = lower(?)
       LIMIT 2`,
      nickname,
    );
  }

  findDiscordIdByPlayerName(player: string): string | undefined {
    return this.db.get<{ discord_id: string }>(
      "SELECT discord_id FROM minecraft_links WHERE lower(player) = lower(?) LIMIT 1",
      player,
    )?.discord_id;
  }
}
