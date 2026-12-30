import type { Database } from "../../core/db/database";

export type MinecraftLinkRow = {
  discord_id: string;
  minecraft_uuid: string;
  player: string;
  linked_at: string | null;
};

export type MinecraftLink = {
  player: string;
  linkedAt: string | null;
};

export class MinecraftLinkRepository {
  constructor(private readonly db: Database) {}

  findByDiscordId(discordId: string): MinecraftLinkRow | undefined {
    return this.db.get<MinecraftLinkRow>(
      "SELECT discord_id, minecraft_uuid, player, linked_at FROM minecraft_links WHERE discord_id = ?",
      discordId,
    );
  }

  save(discordId: string, player: string, linkedAt: string): void {
    this.db.run(
      `INSERT INTO minecraft_links (discord_id, minecraft_uuid, player, linked_at)
       VALUES (?, '', ?, ?)
       ON CONFLICT(discord_id) DO UPDATE SET player = excluded.player, linked_at = excluded.linked_at`,
      discordId,
      player,
      linkedAt,
    );
  }

  delete(discordId: string): boolean {
    return (
      this.db.run("DELETE FROM minecraft_links WHERE discord_id = ?", discordId)
        .changes > 0
    );
  }

  findPlayerForCardNumber(
    number: string,
  ): { number: string; player: string } | undefined {
    return this.db.get<{ number: string; player: string }>(
      `SELECT uc.number AS number, ml.player AS player
       FROM user_cards uc
       JOIN users u ON u.id = uc.user_id
       JOIN minecraft_links ml ON ml.discord_id = u.discord_id
       WHERE uc.number = ?`,
      number,
    );
  }
}

export function linkToDto(
  link: MinecraftLinkRow | null | undefined,
): MinecraftLink | null {
  if (!link) return null;
  return { player: link.player, linkedAt: link.linked_at };
}
