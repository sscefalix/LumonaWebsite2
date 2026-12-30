export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits }).format(
    value,
  );
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours <= 0) return `${rest} мин`;
  return rest ? `${hours} ч ${rest} мин` : `${hours} ч`;
}

export function pluralizeDays(days: number): string {
  const abs = Math.abs(days);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return `${days} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${days} дня`;
  }
  return `${days} дней`;
}

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Moscow",
});

const dateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDateLong(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateFormatter.format(date);
}

export function formatDateTime(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateTimeFormatter.format(date);
}

export function calendarDayMoscow(value: number | Date): number {
  const ms = value instanceof Date ? value.getTime() : value;
  return Math.floor((ms + 3 * 3600 * 1000) / 86_400_000);
}

export function daysSince(createdAt: string): number {
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created)) return 1;
  return Math.max(
    1,
    calendarDayMoscow(Date.now()) - calendarDayMoscow(created),
  );
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(value)} ₽`;
}

export function skinUrlForPlayer(player: string): string {
  return `https://mc-heads.net/skin/${encodeURIComponent(player)}`;
}

export function avatarUrlForPlayer(player: string): string {
  return `https://mc-heads.net/avatar/${encodeURIComponent(player)}/96`;
}
