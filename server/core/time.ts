/** Разбор ISO-метки времени (аналог datetime.fromisoformat с Z → +00:00). */
export function parseIsoTimestamp(value: string): Date {
  const normalized = /Z$/i.test(value) ? value : value;
  return new Date(normalized);
}

export function isParseableTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  return Number.isFinite(Date.parse(value));
}

/** Дата в UTC+3 в формате YYYY-MM-DD. */
export function dateInMoscow(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}
