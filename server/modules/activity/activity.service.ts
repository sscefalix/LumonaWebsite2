import "server-only";
import { getDatabase } from "../../core/db";
import type { Database } from "../../core/db/database";
import { singleton } from "../../core/globals";
import {
  GOALS,
  MAX_GAP_SECONDS,
  type GoalDefinition,
  type GoalMetric,
} from "./activity.constants";

export type ActivityRow = {
  discord_id: string;
  player: string;
  last_seen: number;
  last_day: number;
  seconds: number;
  days: number;
  streak: number;
  best: number;
};

export type GoalProgress = GoalDefinition & { earned: boolean };

export type ActivitySummary = {
  minutes: number;
  days: number;
  streak: number;
  goals: GoalProgress[];
};

export type LeaderboardRow = {
  rank: number;
  player: string;
  minutes: number;
  days: number;
  streak: number;
};

export type Leaderboard = {
  minutes: LeaderboardRow[];
  days: LeaderboardRow[];
  streak: LeaderboardRow[];
};

type ActivityValues = { minutes: number; days: number; streak: number };

function valuesFromRow(row: ActivityRow | undefined): ActivityValues {
  if (!row) return { minutes: 0, days: 0, streak: 0 };
  return {
    minutes: Math.floor(row.seconds / 60),
    days: row.days,
    streak: row.best,
  };
}

const UPSERT_ACTIVITY_SQL = `
INSERT INTO player_activity
  (discord_id, player, last_seen, last_day, seconds, days, streak, best)
VALUES (?, ?, ?, ?, 0, 1, 1, 1)
ON CONFLICT(discord_id, player) DO UPDATE SET
  last_seen = excluded.last_seen,
  last_day = excluded.last_day,
  seconds = player_activity.seconds + CASE
    WHEN (excluded.last_seen - player_activity.last_seen) <= ?
      THEN (excluded.last_seen - player_activity.last_seen)
    ELSE 0
  END,
  days = player_activity.days + CASE
    WHEN player_activity.last_day < excluded.last_day THEN 1 ELSE 0
  END,
  streak = CASE
    WHEN player_activity.last_day = excluded.last_day THEN player_activity.streak
    WHEN player_activity.last_day = excluded.last_day - 1 THEN player_activity.streak + 1
    ELSE 1
  END,
  best = max(
    player_activity.best,
    CASE
      WHEN player_activity.last_day = excluded.last_day THEN player_activity.streak
      WHEN player_activity.last_day = excluded.last_day - 1 THEN player_activity.streak + 1
      ELSE 1
    END
  )
WHERE player_activity.last_seen < excluded.last_seen
`;

/** Учёт игровой активности, достижения и рейтинг игроков. */
export class ActivityService {
  constructor(private readonly db: Database) {}

  /** Записывает снимок онлайна для привязанных игроков (ники регистронезависимы). */
  recordOnline(players: readonly string[], nowSeconds: number): void {
    const names = Array.from(
      new Set(
        players
          .filter((name) => typeof name === "string" && name.length > 0)
          .map((name) => name.toLowerCase()),
      ),
    );
    if (names.length === 0) return;

    const placeholders = names.map(() => "?").join(", ");
    const linked = this.db.all<{ owner: string; nickname: string }>(
      `SELECT min(discord_id) AS owner, lower(player) AS nickname
       FROM minecraft_links
       WHERE lower(player) IN (${placeholders})
       GROUP BY lower(player)
       HAVING count(*) = 1`,
      ...names,
    );
    if (linked.length === 0) return;

    const day = Math.floor((nowSeconds + 3 * 3600) / 86400);
    this.db.transaction(() => {
      for (const row of linked) {
        this.db.run(
          UPSERT_ACTIVITY_SQL,
          row.owner,
          row.nickname,
          nowSeconds,
          day,
          MAX_GAP_SECONDS,
        );
      }
    });
  }

  activityFor(
    discordId: string,
    player: string,
  ): { values: ActivityValues; goals: GoalProgress[] } {
    const row = this.db.get<ActivityRow>(
      "SELECT * FROM player_activity WHERE discord_id = ? AND player = ?",
      discordId,
      player.toLowerCase(),
    );
    const values = valuesFromRow(row);
    const goals = GOALS.map((goal) => ({
      ...goal,
      earned: values[goal.metric] >= goal.target,
    }));
    return { values, goals };
  }

  private goalsFor(values: ActivityValues): GoalProgress[] {
    return GOALS.map((goal) => ({
      ...goal,
      earned: values[goal.metric] >= goal.target,
    }));
  }

  private valuesFor(discordId: string, player: string): ActivityValues {
    const row = this.db.get<ActivityRow>(
      "SELECT * FROM player_activity WHERE discord_id = ? AND player = ?",
      discordId,
      player.toLowerCase(),
    );
    return valuesFromRow(row);
  }

  summaryFor(discordId: string, player: string): ActivitySummary {
    const values = this.valuesFor(discordId, player);
    return { ...values, goals: this.goalsFor(values) };
  }

  earnedGoalsFor(discordId: string, player: string): GoalProgress[] {
    const values = this.valuesFor(discordId, player);
    return this.goalsFor(values).filter((goal) => goal.earned);
  }

  leaderboard(limit = 10): Leaderboard {
    const orderings: Record<GoalMetric, string> = {
      minutes: "pa.seconds DESC, pa.days DESC, pa.seconds DESC, ml.player ASC",
      days: "pa.days DESC, pa.days DESC, pa.seconds DESC, ml.player ASC",
      streak: "pa.best DESC, pa.days DESC, pa.seconds DESC, ml.player ASC",
    };
    const result = {} as Leaderboard;
    for (const metric of ["minutes", "days", "streak"] as const) {
      const rows = this.db.all<{
        player: string;
        seconds: number;
        days: number;
        best: number;
      }>(
        `SELECT ml.player AS player, pa.seconds AS seconds,
                pa.days AS days, pa.best AS best
         FROM player_activity pa
         JOIN minecraft_links ml
           ON ml.discord_id = pa.discord_id
          AND lower(ml.player) = pa.player
         ORDER BY ${orderings[metric]}
         LIMIT ?`,
        limit,
      );
      result[metric] = rows.map((row, index) => ({
        rank: index + 1,
        player: row.player,
        minutes: Math.floor(row.seconds / 60),
        days: row.days,
        streak: row.best,
      }));
    }
    return result;
  }
}

export function getActivityService(): ActivityService {
  return singleton(
    "service:activity",
    () => new ActivityService(getDatabase()),
  );
}
