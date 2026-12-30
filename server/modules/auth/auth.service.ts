import "server-only";
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { getSettings } from "../../config";
import { getDatabase } from "../../core/db";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import {
  SESSION_COOKIE,
  createUserSession,
  readUserSession,
} from "../../core/security/tokens";
import { getVerifyService } from "../verify/verify.service";
import type {
  AuthSessionDto,
  AuthUserDto,
  DiscordMe,
  UserRow,
} from "./auth.types";
import { UserRepository } from "./user.repository";

/** Пользователи, Discord-сессии и профиль авторизованного игрока. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly verify = getVerifyService(),
  ) {}

  userFromToken(token: string | undefined | null): UserRow | null {
    const settings = getSettings();
    const userId = readUserSession(settings, token);
    if (!userId) return null;
    return this.users.findById(userId) ?? null;
  }

  userFromRequest(request: NextRequest): UserRow | null {
    return this.userFromToken(request.cookies.get(SESSION_COOKIE)?.value);
  }

  requireUser(request: NextRequest): UserRow {
    const user = this.userFromRequest(request);
    if (!user) {
      throw new HttpError(401, "Войди через Discord, чтобы продолжить");
    }
    return user;
  }

  isSponsorActive(user: UserRow, nowSeconds = Date.now() / 1000): boolean {
    if (user.is_sponsor === 1) return true;
    const subscription = this.users.findSubscription(user.id);
    return Boolean(subscription && subscription.expires_at > nowSeconds);
  }

  buildUserDto(user: UserRow): AuthUserDto {
    const link = this.verify.getLink(user.discord_id) ?? null;
    const bio = this.users.findBio(user.id);
    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.discord_id}/${user.avatar}.png?size=128`
      : null;
    return {
      id: user.id,
      discordId: user.discord_id,
      username: user.username,
      globalName: user.global_name,
      avatarUrl,
      isSponsor: this.isSponsorActive(user),
      createdAt: user.created_at,
      description: bio?.description ?? "",
      linked: link !== null,
      minecraft: link
        ? { player: link.player, linkedAt: link.linked_at }
        : null,
    };
  }

  sessionInfo(request: NextRequest): AuthSessionDto {
    const user = this.userFromRequest(request);
    return {
      authenticated: user !== null,
      user: user ? this.buildUserDto(user) : null,
    };
  }

  upsertDiscordUser(me: DiscordMe): UserRow {
    const discordId = me.id;
    const existing = this.users.findByDiscordId(discordId);
    const globalName =
      typeof me.global_name === "string" ? me.global_name : null;
    const avatar = typeof me.avatar === "string" ? me.avatar : null;

    if (!existing) {
      const user: UserRow = {
        id: randomUUID().replace(/-/g, ""),
        discord_id: discordId,
        username: me.username,
        global_name: globalName,
        avatar,
        is_sponsor: 0,
        created_at: new Date().toISOString(),
      };
      this.users.insert(user);
      return user;
    }
    this.users.updateDiscordProfile(
      existing.id,
      me.username,
      globalName,
      avatar,
    );
    return this.users.findById(existing.id) as UserRow;
  }

  issueSession(userId: string): string {
    return createUserSession(getSettings(), userId);
  }

  updateDescription(userId: string, description: string): string {
    const trimmed = description.trim();
    this.users.upsertBio(userId, trimmed);
    return trimmed;
  }
}

export function getAuthService(): AuthService {
  return singleton(
    "service:auth",
    () => new AuthService(new UserRepository(getDatabase())),
  );
}
