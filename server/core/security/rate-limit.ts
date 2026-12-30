import { HttpError } from "../http/errors";

const LOGIN_WINDOW_SECONDS = 5 * 60;
const LOGIN_ATTEMPTS = 8;

type FailureRecord = { count: number; expires: number };

/** Ограничение попыток входа редактора по IP (в памяти процесса). */
export class LoginAttemptLimiter {
  private readonly failures = new Map<string, FailureRecord>();

  private prune(now: number): void {
    for (const [address, record] of this.failures) {
      if (record.expires <= now) this.failures.delete(address);
    }
  }

  ensureAllowed(address: string, now = Date.now() / 1000): void {
    this.prune(now);
    const record = this.failures.get(address);
    if (record && record.count >= LOGIN_ATTEMPTS) {
      throw new HttpError(429, "Too many sign-in attempts");
    }
  }

  registerFailure(address: string, now = Date.now() / 1000): void {
    const record = this.failures.get(address);
    if (record) {
      record.count += 1;
    } else {
      this.failures.set(address, {
        count: 1,
        expires: now + LOGIN_WINDOW_SECONDS,
      });
    }
  }

  clear(address: string): void {
    this.failures.delete(address);
  }

  reset(): void {
    this.failures.clear();
  }
}
