import type { CSSProperties } from "react";

/** Возвращает CSS-переменную с безопасно экранированным URL скина. */
export function skinStyle(skin: string): CSSProperties {
  return { "--skin": `url(${JSON.stringify(skin)})` } as CSSProperties;
}
