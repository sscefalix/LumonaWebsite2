import "server-only";
import type { NextRequest } from "next/server";
import { getSettings } from "../../config";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import {
  EDITOR_COOKIE,
  isEditorAuthenticated,
  isEditorConfigured,
} from "../../core/security/tokens";
import { LoginAttemptLimiter } from "../../core/security/rate-limit";

/** Проверка доступа к API редактора и ограничение попыток входа. */
export class EditorService {
  private readonly limiter: LoginAttemptLimiter;

  constructor() {
    this.limiter = new LoginAttemptLimiter();
  }

  get configured(): boolean {
    return isEditorConfigured(getSettings().adminPassword);
  }

  isAuthenticated(request: NextRequest): boolean {
    const settings = getSettings();
    return isEditorAuthenticated(
      settings.adminPassword,
      request.cookies.get(EDITOR_COOKIE)?.value,
    );
  }

  requireEditor(request: NextRequest): void {
    if (!this.isAuthenticated(request)) {
      throw new HttpError(401, "Editor sign-in required");
    }
  }

  ensureAllowed(address: string): void {
    this.limiter.ensureAllowed(address);
  }

  registerFailure(address: string): void {
    this.limiter.registerFailure(address);
  }

  clearFailures(address: string): void {
    this.limiter.clear(address);
  }
}

export function getEditorService(): EditorService {
  return singleton("service:editor", () => new EditorService());
}
