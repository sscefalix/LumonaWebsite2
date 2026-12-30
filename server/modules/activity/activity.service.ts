import "server-only";
import { getDatabase } from "../../core/db";
import { singleton } from "../../core/globals";
import { UserRepository } from "../auth/user.repository";
import {
  getStatsService,
  type StatsPlayer,
  type StatsService,
} from "../stats/stats.service";
import {
  GOALS,
  type GoalDefinition,
  type GoalMetric,
} from "./activity.constants";

export type GoalProgress = GoalDefinition & { earned: boolean };

export type ActivitySummary = {
  player: string;
  uuid: string;
  server: string;
  online: boolean;
  minutes: number;
  playtimeSeconds: number;
  days: number;
  streak: number;
  currentStreak: number;
  blocksMined: number;
  blocksPlaced: number;
  deaths: number;
  playerKills: number;
  mobKills: number;
  distanceMeters: number;
  advancements: number;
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

const LEADERBOARD_FETCH_LIMIT = 100;

function valuesFromStats(stats: StatsPlayer | null): ActivityValues {
  if (!stats) return { minutes: 0, days: 0, streak: 0 };
  return {
    minutes: Math.floor(stats.playtimeSeconds / 60),
    days: stats.activeDays,
    streak: stats.bestStreak,
  };
}

function goalsFor(values: ActivityValues): GoalProgress[] {
  return GOALS.map((goal) => ({
    ...goal,
    earned: values[goal.metric] >= goal.target,
  }));
}

function summaryFrom(
  stats: StatsPlayer | null,
  fallbackPlayer: string,
): ActivitySummary {
  const values = valuesFromStats(stats);
  return {
    player: stats?.player || fallbackPlayer,
    uuid: stats?.uuid ?? "",
    server: stats?.server ?? "",
    online: stats?.online ?? false,
    minutes: values.minutes,
    playtimeSeconds: stats?.playtimeSeconds ?? 0,
    days: values.days,
    streak: values.streak,
    currentStreak: stats?.streak ?? 0,
    blocksMined: stats?.blocksMined ?? 0,
    blocksPlaced: stats?.blocksPlaced ?? 0,
    deaths: stats?.deaths ?? 0,
    playerKills: stats?.playerKills ?? 0,
    mobKills: stats?.mobKills ?? 0,
    distanceMeters: stats?.distanceMeters ?? 0,
    advancements: stats?.advancements ?? 0,
    goals: goalsFor(values),
  };
}

/** Преобразует ответы плагина LumonaStats в формат кабинета, целей и рейтингов. */
export class ActivityService {
  constructor(
    private readonly stats: StatsService,
    private readonly users: UserRepository,
  ) {}

  async summaryFor(player: string): Promise<ActivitySummary> {
    const stats = await this.stats.player(player);
    return summaryFrom(stats, player);
  }

  async earnedGoalsFor(player: string): Promise<GoalProgress[]> {
    const summary = await this.summaryFor(player);
    return summary.goals.filter((goal) => goal.earned);
  }

  async leaderboard(limit = 10): Promise<Leaderboard> {
    const safeLimit = Math.max(1, Math.trunc(limit));
    const linked = this.users.linkedPlayerNames();
    if (linked.size === 0) return { minutes: [], days: [], streak: [] };

    const [playtime, activeDays, bestStreak] = await Promise.all([
      this.stats.leaderboard("playtime", LEADERBOARD_FETCH_LIMIT, 0),
      this.stats.leaderboard("active_days", LEADERBOARD_FETCH_LIMIT, 0),
      this.stats.leaderboard("streak", LEADERBOARD_FETCH_LIMIT, 0),
    ]);

    const mapRows = (
      page: Awaited<ReturnType<StatsService["leaderboard"]>>,
      metric: GoalMetric,
    ): LeaderboardRow[] =>
      page.entries
        .filter((entry) => linked.has(entry.player.toLowerCase()))
        .slice(0, safeLimit)
        .map((entry, index) => ({
          rank: index + 1,
          player: entry.player,
          minutes: metric === "minutes" ? Math.floor(entry.value / 60) : 0,
          days: metric === "days" ? Math.round(entry.value) : 0,
          streak: metric === "streak" ? Math.round(entry.value) : 0,
        }));

    return {
      minutes: mapRows(playtime, "minutes"),
      days: mapRows(activeDays, "days"),
      streak: mapRows(bestStreak, "streak"),
    };
  }
}

export function getActivityService(): ActivityService {
  return singleton(
    "service:activity",
    () =>
      new ActivityService(getStatsService(), new UserRepository(getDatabase())),
  );
}
