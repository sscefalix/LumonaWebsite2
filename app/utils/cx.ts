export type ClassValue = string | false | null | undefined;

/** Объединяет непустые CSS-классы в одну строку. */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
