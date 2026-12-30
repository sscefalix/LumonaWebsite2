import "server-only";

type Env = Readonly<Record<string, string | undefined>>;

function value(env: Env, name: string, fallback = ""): string {
  const raw = env[name];
  return raw === undefined || raw === "" ? fallback : raw;
}

/** Настройки приложения из переменных окружения (аналог backend/app/config.py). */
export class Settings {
  readonly databasePath: string;
  readonly applicationsDir: string;
  readonly adminPassword: string;
  readonly sessionSecret: string;
  readonly discordClientId: string;
  readonly discordClientSecret: string;
  readonly discordBotToken: string;
  readonly discordGuildId: string;
  readonly discordRedirectUri: string;
  readonly frontendUrl: string;
  readonly redisUrl: string;
  readonly statsServername: string;
  readonly moderationServername: string;
  readonly shopKey: string;
  readonly shopId: string;
  readonly shopServerId: string;

  constructor(env: Env = process.env) {
    this.databasePath = value(
      env,
      "LUMONA_CONTENT_DATABASE",
      ".data/lumona-content.sqlite",
    );
    this.applicationsDir = value(
      env,
      "LUMONA_APPLICATIONS_DIR",
      ".data/applications",
    );
    this.adminPassword = env.LUMONA_ADMIN_PASSWORD ?? "";
    this.sessionSecret = env.LUMONA_SESSION_SECRET || env.SESSION_SECRET || "";
    this.discordClientId = env.DISCORD_CLIENT_ID ?? "";
    this.discordClientSecret = env.DISCORD_CLIENT_SECRET ?? "";
    this.discordBotToken = env.DISCORD_BOT_TOKEN ?? "";
    this.discordGuildId = value(env, "DISCORD_GUILD_ID", "1580268053072191570");
    this.frontendUrl = value(
      env,
      "LUMONA_FRONTEND_URL",
      value(env, "APP_URL", "http://localhost:3000"),
    ).replace(/\/+$/, "");
    this.discordRedirectUri = value(
      env,
      "DISCORD_REDIRECT_URI",
      `${this.frontendUrl}/api/auth/discord/callback`,
    );
    this.redisUrl = value(env, "LUMONA_REDIS_URL", "redis://localhost:6379/0");
    this.statsServername =
      env.LUMONA_STATS_SERVERNAME === undefined
        ? "velocity"
        : env.LUMONA_STATS_SERVERNAME;
    this.moderationServername =
      env.LUMONA_MODERATION_SERVERNAME === undefined
        ? "lobby"
        : env.LUMONA_MODERATION_SERVERNAME;
    this.shopKey = env.EASYDONATE_SHOP_KEY ?? "";
    this.shopId = env.EASYDONATE_SHOP_ID ?? "";
    this.shopServerId = env.EASYDONATE_SERVER_ID ?? "";
  }

  get editorConfigured(): boolean {
    return this.adminPassword.length >= 32;
  }

  get oauthConfigured(): boolean {
    return Boolean(this.discordClientId && this.discordClientSecret);
  }

  get shopConfigured(): boolean {
    return Boolean(this.shopKey && this.shopServerId);
  }

  get callbackConfigured(): boolean {
    return Boolean(this.shopKey && this.shopId && this.shopServerId);
  }
}

let settingsInstance: Settings | null = null;

export function getSettings(): Settings {
  if (!settingsInstance) settingsInstance = new Settings();
  return settingsInstance;
}
