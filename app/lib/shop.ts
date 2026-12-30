import type { ShopItem } from "./types";

export type ShopSection = {
  id: number | null;
  label: string;
  items: ShopItem[];
};

export type ShopBundlePreviewItem = {
  model: string;
  name: string;
  image: string | null | undefined;
};

export type ShopBundle = {
  product: ShopItem;
  items: ShopItem[];
  preview: ShopBundlePreviewItem[];
  savings: number;
  savingsPercent: number;
  complete: boolean;
  categories: ShopSection[];
};

export const CART_LIMIT = 10;

export function categoryLabel(item: ShopItem): string {
  return (
    item.category_name ||
    (item.category_id == null
      ? "Без категории"
      : `Категория №${item.category_id}`)
  );
}

export function cosmeticSections(items: ShopItem[]): ShopSection[] {
  const sections = new Map<number | null, ShopSection>();
  for (const item of items) {
    const id = item.category_id;
    const section = sections.get(id) ?? {
      id,
      label: categoryLabel(item),
      items: [],
    };
    section.items.push(item);
    sections.set(id, section);
  }
  return Array.from(sections.values());
}

function isBundle(item: ShopItem): boolean {
  return (
    item.cosmetics.length > 1 ||
    item.cosmetics.includes("all") ||
    /^(наборы|bundles)$/iu.test(item.category_name?.trim() ?? "") ||
    /^(набор|bundle)(?:\s|:|«|$)/iu.test(item.name.trim())
  );
}

export function cosmeticCatalog(products: ShopItem[]): {
  singles: ShopItem[];
  bundles: ShopBundle[];
  groups: Map<number, ShopItem[]>;
} {
  const singles: ShopItem[] = [];
  const sets: ShopItem[] = [];
  const byModel = new Map<string, ShopItem>();
  const groups = new Map<number, ShopItem[]>();

  for (const product of products) {
    if (product.group_id != null) {
      const group = groups.get(product.group_id) ?? [];
      group.push(product);
      groups.set(product.group_id, group);
    }
    if (isBundle(product)) {
      sets.push(product);
      continue;
    }
    singles.push(product);
    const model = product.cosmetics[0];
    if (
      model &&
      product.price < (byModel.get(model)?.price ?? Number.POSITIVE_INFINITY)
    ) {
      byModel.set(model, product);
    }
  }

  const bundles = sets.map((product) => {
    const all = product.cosmetics.includes("all");
    const models = all ? Array.from(byModel.keys()) : product.cosmetics;
    const items = models.flatMap((model) => {
      const item = byModel.get(model);
      return item ? [item] : [];
    });
    const preview = models.map((model) => {
      const item = byModel.get(model);
      return { model, name: item?.name ?? model, image: item?.image };
    });
    const complete = !all && items.length > 1 && items.length === models.length;
    const total = items.reduce(
      (sum, item) => sum + Math.round(item.price * 100),
      0,
    );
    const savedCents = complete
      ? Math.max(0, total - Math.round(product.price * 100))
      : 0;
    const savings = savedCents / 100;
    const savingsPercent =
      total > 0 ? Math.round((savedCents * 100) / total) : 0;
    const categories = cosmeticSections(items.length ? items : [product]);
    return {
      product,
      items,
      preview,
      savings,
      savingsPercent,
      complete,
      categories,
    };
  });

  return { singles, bundles, groups };
}

export function cartProducts(ids: number[], products: ShopItem[]): ShopItem[] {
  const available = new Map(products.map((item) => [item.id, item]));
  return Array.from(new Set(ids))
    .flatMap((id) => {
      const item = available.get(id);
      return item ? [item] : [];
    })
    .slice(0, CART_LIMIT);
}

export function cartTotals(items: ShopItem[]): {
  total: number;
  base: number;
  savings: number;
} {
  let total = 0;
  let base = 0;
  for (const item of items) {
    total += Math.round(item.price * 100);
    base += Math.round((item.old_price ?? item.price) * 100);
  }
  return {
    total: total / 100,
    base: base / 100,
    savings: (base - total) / 100,
  };
}
