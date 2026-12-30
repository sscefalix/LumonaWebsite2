import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Settings } from "../../config";

export const EDITOR_COOKIE = "lumona_editor";
export const SESSION_COOKIE = "lumona_session";
export const OAUTH_STATE_COOKIE = "lumona_oauth_state";

export const EDITOR_SESSION_MAX_AGE = 8 * 60 * 60;
export const USER_SESSION_MAX_AGE = 30 * 24 * 60 * 60;
export const OAUTH_STATE_MAX_AGE = 10 * 60;

type TokenPayload = Record<string, unknown>;

function safeStringEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Подписанные токены: base64url(JSON) + hex HMAC-SHA256 (совместимо с FastAPI-версией). */
export class TokenSigner {
  constructor(private readonly secret: Buffer) {}

  create(data: TokenPayload): string {
    const payload = Buffer.from(JSON.stringify(data), "utf8").toString(
      "base64url",
    );
    const signature = createHmac("sha256", this.secret)
      .update(payload, "ascii")
      .digest("hex");
    return `${payload}.${signature}`;
  }

  read(token: string | undefined | null): TokenPayload | null {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, signature] = parts;
    if (!payload || !signature) return null;
    const expected = createHmac("sha256", this.secret)
      .update(payload, "ascii")
      .digest("hex");
    if (!safeStringEqual(signature, expected)) return null;
    try {
      const parsed: unknown = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8"),
      );
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        return null;
      }
      return parsed as TokenPayload;
    } catch {
      return null;
    }
  }
}

export function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function isEditorConfigured(password: string): boolean {
  return password.length >= 32;
}

export function editorSigner(password: string): TokenSigner {
  return new TokenSigner(sha256(password));
}

export function createEditorToken(password: string): string {
  return editorSigner(password).create({
    editor: true,
    exp: Date.now() / 1000 + EDITOR_SESSION_MAX_AGE,
  });
}

export function isEditorAuthenticated(
  password: string,
  token: string | undefined | null,
): boolean {
  if (!isEditorConfigured(password)) return false;
  const data = editorSigner(password).read(token);
  return Boolean(
    data &&
    data.editor === true &&
    typeof data.exp === "number" &&
    data.exp > Date.now() / 1000,
  );
}

/** Ключ пользовательских сессий: явный секрет, иначе производная от пароля редактора. */
export function sessionSecret(settings: Settings): Buffer {
  if (settings.sessionSecret) return sha256(settings.sessionSecret);
  if (isEditorConfigured(settings.adminPassword)) {
    return sha256(`${settings.adminPassword}:sessions`);
  }
  return sha256("lumona-dev-insecure-session-secret");
}

export function createUserSession(settings: Settings, userId: string): string {
  return new TokenSigner(sessionSecret(settings)).create({
    uid: userId,
    exp: Date.now() / 1000 + USER_SESSION_MAX_AGE,
  });
}

export function readUserSession(
  settings: Settings,
  token: string | undefined | null,
): string | null {
  const data = new TokenSigner(sessionSecret(settings)).read(token);
  if (
    data &&
    typeof data.uid === "string" &&
    typeof data.exp === "number" &&
    data.exp > Date.now() / 1000
  ) {
    return data.uid;
  }
  return null;
}

export function passwordsMatch(expected: string, actual: string): boolean {
  const expectedDigest = sha256(expected);
  const actualDigest = sha256(actual);
  return timingSafeEqual(expectedDigest, actualDigest);
}
