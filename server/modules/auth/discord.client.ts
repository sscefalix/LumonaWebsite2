import type { Settings } from "../../config";
import type { DiscordMe } from "./auth.types";

const DISCORD_API = "https://discord.com/api/v10";
const REQUEST_TIMEOUT_MS = 30_000;

type TokenResponse = { access_token?: unknown };

function warn(message: string): void {
  console.warn(`[auth] ${message}`);
}

/** HTTP-клиент Discord OAuth2 и добавления участника на сервер. */
export class DiscordClient {
  constructor(private readonly settings: Settings) {}

  configured(): boolean {
    return Boolean(
      this.settings.discordClientId && this.settings.discordClientSecret,
    );
  }

  authorizeUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.settings.discordClientId,
      redirect_uri: this.settings.discordRedirectUri,
      response_type: "code",
      scope: "identify guilds.join",
      state,
      prompt: "consent",
    });
    return `${DISCORD_API}/oauth2/authorize?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
  ): Promise<{ me: DiscordMe; accessToken: string } | null> {
    const tokenBody = new URLSearchParams({
      client_id: this.settings.discordClientId,
      client_secret: this.settings.discordClientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: this.settings.discordRedirectUri,
    });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const tokenResponse = await fetch(`${DISCORD_API}/oauth2/token`, {
          method: "POST",
          body: tokenBody,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          cache: "no-store",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (tokenResponse.status !== 200) return null;
        const tokenPayload = (await tokenResponse.json()) as TokenResponse;
        const accessToken = tokenPayload.access_token;
        if (typeof accessToken !== "string") return null;

        const meResponse = await fetch(`${DISCORD_API}/users/@me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (meResponse.status !== 200) return null;
        const me = (await meResponse.json()) as DiscordMe;
        return { me, accessToken };
      } catch {
        // Discord иногда отдаёт таймауты на рукопожатии — пробуем ещё раз.
        continue;
      }
    }
    return null;
  }

  /** Добавляет пользователя на сервер Lumona (scope guilds.join). */
  async joinGuild(accessToken: string, userId: string): Promise<boolean> {
    const botToken = this.settings.discordBotToken.trim();
    if (!botToken) return false;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(
          `${DISCORD_API}/guilds/${this.settings.discordGuildId}/members/${userId}`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bot ${botToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ access_token: accessToken }),
            cache: "no-store",
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          },
        );
        if (response.status === 201 || response.status === 204) return true;
        const text = await response.text().catch(() => "");
        warn(
          `Auto-join rejected for user ${userId}: ${response.status} ${text.slice(0, 300)}`,
        );
      } catch (error) {
        warn(
          `Auto-join network error for user ${userId}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return false;
  }
}
