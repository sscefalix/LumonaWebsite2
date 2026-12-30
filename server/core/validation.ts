import { HttpError } from "./http/errors";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === "string";
}

export function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

/** Проверка «int, не bool» в терминах Python/Pydantic. */
export function isStrictInt(value: unknown): value is number {
  return isInteger(value) && !Number.isNaN(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function hasOnlyKeys(
  record: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): boolean {
  return Object.keys(record).every((key) => allowed.has(key));
}

export function invalid(message: string): never {
  throw new HttpError(422, message);
}

export function assertRecord(
  value: unknown,
  message = "Invalid request body",
): asserts value is Record<string, unknown> {
  if (!isRecord(value)) invalid(message);
}

export function optionalString(
  record: Record<string, unknown>,
  key: string,
  fallback = "",
): string {
  const value = record[key];
  if (value === undefined || value === null) return fallback;
  if (!isString(value)) invalid("Invalid request body");
  return value;
}

export function requiredString(
  record: Record<string, unknown>,
  key: string,
  options: { maxLength?: number; minLength?: number; pattern?: RegExp } = {},
): string {
  const value = record[key];
  if (!isString(value)) invalid("Invalid request body");
  if (options.minLength !== undefined && value.length < options.minLength) {
    invalid("Invalid request body");
  }
  if (options.maxLength !== undefined && value.length > options.maxLength) {
    invalid("Invalid request body");
  }
  if (options.pattern && !options.pattern.test(value)) {
    invalid("Invalid request body");
  }
  return value;
}

export function strictInteger(
  record: Record<string, unknown>,
  key: string,
  options: { min?: number; max?: number } = {},
): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    invalid("Invalid request body");
  }
  if (options.min !== undefined && value < options.min) {
    invalid("Invalid request body");
  }
  if (options.max !== undefined && value > options.max) {
    invalid("Invalid request body");
  }
  return value;
}
