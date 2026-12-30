import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSettings } from "../../config";
import { HttpError } from "../../core/http/errors";
import { isHttpsRequest, readJsonBody } from "../../core/http/request";
import {
  apiError,
  apiResponse,
  NO_STORE_HEADERS,
} from "../../core/http/response";
import {
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE,
  SESSION_COOKIE,
  USER_SESSION_MAX_AGE,
} from "../../core/security/tokens";
import { isRecord } from "../../core/validation";
import { getAuthService } from "../../modules/auth/auth.service";
import type { DiscordMe } from "../../modules/auth/auth.types";
import { DiscordClient } from "../../modules/auth/discord.client";
import { getVerifyService } from "../../modules/verify/verify.service";

function redirectResponse(location: string, status = 302): NextResponse {
  return new NextResponse(null, {
    status,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
}

function clearCookie(response: NextResponse, name: string): void {
  response.cookies.set(name, "", {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    sameSite: "lax",
  });
}

function envelope(data: unknown): Record<string, unknown> {
  return { ok: true, status_code: 200, data };
}

export function getDiscordLogin(): Response {
  const settings = getSettings();
  const discord = new DiscordClient(settings);
  if (!discord.configured()) {
    return apiError(503, "Discord OAuth не настроен");
  }
  const state = randomBytes(24).toString("base64url");
  const response = redirectResponse(discord.authorizeUrl(state));
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    maxAge: OAUTH_STATE_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return response;
}

export async function getDiscordCallback(
  request: NextRequest,
): Promise<Response> {
  const settings = getSettings();
  const frontend = settings.frontendUrl;
  const discord = new DiscordClient(settings);
  const auth = getAuthService();
  const verify = getVerifyService();

  const query = request.nextUrl.searchParams;
  const code = query.get("code") ?? "";
  const state = query.get("state") ?? "";
  const error = query.get("error") ?? "";

  const redirectWithError = (reason: string): NextResponse => {
    const response = redirectResponse(`${frontend}/login?error=${reason}`);
    clearCookie(response, OAUTH_STATE_COOKIE);
    return response;
  };

  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value ?? "";
  if (
    error ||
    !code ||
    !state ||
    state !== expectedState ||
    !discord.configured()
  ) {
    console.warn(
      "[auth] OAuth callback rejected:",
      JSON.stringify({
        error,
        codePresent: Boolean(code),
        stateOk: Boolean(state) && state === expectedState,
      }),
    );
    return redirectWithError("oauth");
  }

  const exchanged = await discord.exchangeCode(code);
  if (!exchanged) {
    console.warn("[auth] Discord exchange/network failed after retries");
    return redirectWithError("oauth");
  }
  const { me, accessToken } = exchanged;
  if (
    typeof me.id !== "string" ||
    typeof me.username !== "string" ||
    !me.id ||
    !me.username
  ) {
    return redirectWithError("oauth");
  }

  const joined = await discord.joinGuild(accessToken, me.id);
  if (!joined) {
    console.warn(
      `[auth] Auto-join failed for user ${me.id}: no bot token, bot is not on guild ${settings.discordGuildId}, or Discord rejected request`,
    );
    return redirectWithError("join-failed");
  }

  const discordMe: DiscordMe = {
    id: me.id,
    username: me.username,
    global_name: me.global_name,
    avatar: me.avatar,
  };
  const user = auth.upsertDiscordUser(discordMe);
  const link = await verify.resolveLinkOnLogin(user.discord_id);
  const token = auth.issueSession(user.id);
  const destination = link ? "/profile" : "/verify";
  const response = redirectResponse(`${frontend}${destination}`);
  response.cookies.set(SESSION_COOKIE, token, {
    maxAge: USER_SESSION_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
  });
  clearCookie(response, OAUTH_STATE_COOKIE);
  return response;
}

export function getAuthSession(request: NextRequest): Response {
  return apiResponse({ data: getAuthService().sessionInfo(request) });
}

export function postAuthLogout(): Response {
  const response = NextResponse.json(envelope({ authenticated: false }), {
    status: 200,
  });
  clearCookie(response, SESSION_COOKIE);
  return response;
}

export async function putMeDescription(
  request: NextRequest,
): Promise<Response> {
  const auth = getAuthService();
  const user = auth.requireUser(request);
  const body = await readJsonBody(request, 64 * 1024);
  if (
    !isRecord(body) ||
    !Object.keys(body).every((key) => key === "description")
  ) {
    throw new HttpError(422, "Invalid profile description");
  }
  const description = body.description;
  if (
    typeof description !== "string" ||
    description.length > 70 ||
    /[\r\n\u2028\u2029]/.test(description)
  ) {
    throw new HttpError(422, "Invalid profile description");
  }
  const saved = auth.updateDescription(user.id, description);
  return apiResponse({ data: { description: saved } });
}

export { NO_STORE_HEADERS };
