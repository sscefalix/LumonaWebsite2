import { NextRequest, NextResponse } from "next/server";
import {
  origin,
  clientId,
  secret,
  ready,
  stateName,
  demoName,
  cookieOptions,
  sessionName,
  lifetime,
  createSession,
} from "../session";

const DISCORD_API = "https://discord.com/api";
const REQUEST_TIMEOUT_MS = 8000;

type DiscordTokenResponse = { access_token?: unknown };
type DiscordUserResponse = {
  id?: unknown;
  username?: unknown;
  global_name?: unknown;
};

async function exchangeCode(code: string): Promise<string | null> {
  if (!clientId || !secret || !origin) return null;
  const response = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: secret,
      grant_type: "authorization_code",
      code,
      redirect_uri: `${origin}/login/callback`,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const { access_token: accessToken } =
    (await response.json()) as DiscordTokenResponse;
  return typeof accessToken === "string" && accessToken ? accessToken : null;
}

async function fetchDiscordUser(
  accessToken: string,
): Promise<{ id: string; username: string; globalName?: string } | null> {
  const response = await fetch(`${DISCORD_API}/v10/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const user = (await response.json()) as DiscordUserResponse;
  if (typeof user.id !== "string" || typeof user.username !== "string") {
    return null;
  }
  if (!user.id || !user.username) return null;
  return {
    id: user.id,
    username: user.username,
    globalName:
      typeof user.global_name === "string" && user.global_name
        ? user.global_name
        : undefined,
  };
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams;
  const code = query.get("code");
  const state = req.cookies.get(stateName)?.value;

  if (!ready || !clientId || !secret || !origin) {
    return NextResponse.redirect(
      new URL("/login?error=discord", origin || req.url),
    );
  }

  const failure = NextResponse.redirect(
    new URL("/login?error=discord", origin),
  );
  if (!state || state !== query.get("state")) return failure;

  failure.cookies.delete(stateName);
  if (!code) return failure;

  try {
    const accessToken = await exchangeCode(code);
    if (!accessToken) return failure;

    const user = await fetchDiscordUser(accessToken);
    if (!user) return failure;

    const success = NextResponse.redirect(new URL("/account", origin));
    success.cookies.delete(demoName);
    success.cookies.delete(stateName);
    success.cookies.set(
      sessionName,
      createSession(user.id, user.globalName || user.username),
      { ...cookieOptions, maxAge: lifetime },
    );
    return success;
  } catch {
    return failure;
  }
}
