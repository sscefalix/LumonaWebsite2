import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

function resolveOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

export const origin = resolveOrigin(process.env.APP_URL);
export const clientId = process.env.DISCORD_CLIENT_ID;
export const secret = process.env.DISCORD_CLIENT_SECRET;
const key = process.env.SESSION_SECRET;

export const ready = Boolean(
  clientId &&
  secret &&
  key &&
  key.length >= 32 &&
  origin &&
  (origin.startsWith("https://") || process.env.NODE_ENV !== "production"),
);

export const cookieOptions = {
  httpOnly: true,
  secure: origin?.startsWith("https://") ?? false,
  sameSite: "lax" as const,
  path: "/",
};

export const sessionName = "lumona_session";
export const demoName = "lumona_preview";
export const stateName = "lumona_state";
export const lifetime = 7 * 86400;

export type PlayerSession = {
  id: string;
  name: string;
  expires: number;
};

// Только для показа демо. Для проверки доступа используется currentPlayer().
export async function previewEnabled(): Promise<boolean> {
  return (await cookies()).get(demoName)?.value === "1";
}

function sign(data: string): string {
  if (!key) throw new Error("Missing session secret");
  return createHmac("sha256", key).update(data).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createSession(id: string, name: string): string {
  const session: PlayerSession = {
    id,
    name,
    expires: Date.now() + lifetime * 1000,
  };
  const data = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${data}.${sign(data)}`;
}

function parseSession(data: string): PlayerSession | null {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8"),
    );
    if (typeof value !== "object" || value === null) return null;
    const { id, name, expires } = value as Record<string, unknown>;
    if (
      typeof id !== "string" ||
      typeof name !== "string" ||
      typeof expires !== "number" ||
      !Number.isFinite(expires)
    ) {
      return null;
    }
    return { id, name, expires };
  } catch {
    return null;
  }
}

export async function currentPlayer(): Promise<PlayerSession | null> {
  const session = (await cookies()).get(sessionName)?.value;
  if (!session || !ready) return null;

  const [data, signature, ...rest] = session.split(".");
  if (!data || !signature || rest.length > 0) return null;
  if (!safeEqual(signature, sign(data))) return null;

  const player = parseSession(data);
  return player && player.expires > Date.now() ? player : null;
}
