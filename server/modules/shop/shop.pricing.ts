const COSMETIC_COMMAND_PATTERN =
  /^\/?cosmetics\s+grant\s+\{user\}\s+(?:lumonamod:)?([a-z0-9_.-]+)$/;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

export function roundHalfUp(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.floor(value * factor + 0.5 + 1e-9) / factor;
}

/** Копейки из рублёвой цены (целые числа для точных расчётов). */
export function toCents(value: number): number {
  return Math.round(value * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

/** Скидка в процентах от цены в копейках с округлением half-up до копейки. */
export function applyPercent(cents: number, sale: number): number {
  return Math.floor((cents * (100 - sale) + 50) / 100);
}

export function discountPercent(price: number, oldPrice: number): number {
  const value = 100 * (1 - price / oldPrice);
  return Math.round(value * 10) / 10;
}

export type PricingFields = {
  price: number;
  old_price?: number;
  discount?: number;
  promotion?: string;
};

export function priceProduct(
  product: { id: number; price: number; old_price: number | null },
  sales: readonly import("./shop.types").Sale[],
): PricingFields {
  let best: import("./shop.types").Sale | null = null;
  for (const sale of sales) {
    if (!sale.products.some((target) => target.id === product.id)) continue;
    if (!best || sale.sale > best.sale) best = sale;
  }
  if (best) {
    const price = roundHalfUp((product.price * (100 - best.sale)) / 100, 2);
    return {
      price,
      old_price: product.price,
      discount: best.sale,
      promotion: best.name,
    };
  }
  if (product.old_price && product.old_price > product.price) {
    return {
      price: product.price,
      old_price: product.old_price,
      discount: discountPercent(product.price, product.old_price),
    };
  }
  return { price: product.price };
}

function unescapeHtml(value: string): string {
  return value.replace(
    /&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi,
    (match, entity: string) => {
      if (entity[0] === "#") {
        const code =
          entity[1] === "x" || entity[1] === "X"
            ? Number.parseInt(entity.slice(2), 16)
            : Number.parseInt(entity.slice(1), 10);
        if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) {
          return match;
        }
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    },
  );
}

export function cleanDescription(description: string | null): string {
  const withBreaks = (description ?? "").replace(
    /<(?:br\s*\/?|\/p|\/li)>/gi,
    "\n",
  );
  return unescapeHtml(withBreaks.replace(/<[^>]+>/g, "")).trim();
}

export function extractCosmetics(commands: string[] | null): string[] {
  const cosmetics: string[] = [];
  for (const command of commands ?? []) {
    const match = COSMETIC_COMMAND_PATTERN.exec(command.trim().toLowerCase());
    const model = match?.[1];
    if (model && !cosmetics.includes(model)) cosmetics.push(model);
  }
  return cosmetics;
}
