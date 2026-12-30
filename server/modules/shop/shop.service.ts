import "server-only";
import { getSettings, type Settings } from "../../config";
import { singleton } from "../../core/globals";
import { isRecord } from "../../core/validation";
import { ShopCache } from "./shop.cache";
import { EasyDonateClient } from "./shop.easydonate.client";
import { CartError, isCartError, ShopConfigurationError } from "./shop.errors";
import {
  cleanDescription,
  extractCosmetics,
  priceProduct,
  toCents,
  fromCents,
  applyPercent,
} from "./shop.pricing";
import type {
  CartInput,
  Coupon,
  OrderInput,
  PromoResult,
  PublicProduct,
  Sale,
  SaleTarget,
  ShopProductRaw,
} from "./shop.types";

const CATALOG_TTL_MS = 60_000;
const CATEGORY_TTL_MS = 60_000;
const COUPON_TTL_MS = 30_000;

type RawQuote = {
  prices: Map<number, number>;
  totalCents: number;
  promo: PromoResult | null;
};

function invalidPayload(message = "Invalid catalog data"): never {
  throw new Error(message);
}

function optionalInt(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return invalidPayload();
  }
  return value;
}

function optionalString(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return invalidPayload();
  return value;
}

function parseBoolean(value: unknown): boolean {
  if (value === undefined) return false;
  if (typeof value === "boolean") return value;
  if (value === 1 || value === 0) return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return invalidPayload();
}

function parseProduct(value: unknown): ShopProductRaw {
  if (!isRecord(value)) return invalidPayload();
  const id = value.id;
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    return invalidPayload();
  }
  if (typeof value.name !== "string") return invalidPayload();
  if (
    typeof value.price !== "number" ||
    !Number.isFinite(value.price) ||
    value.price < 0
  ) {
    return invalidPayload();
  }
  let commands: string[] | null = null;
  if (value.commands !== undefined && value.commands !== null) {
    if (
      !Array.isArray(value.commands) ||
      !value.commands.every((item) => typeof item === "string")
    ) {
      return invalidPayload();
    }
    commands = value.commands;
  }
  let oldPrice: number | null = null;
  if (value.old_price !== undefined && value.old_price !== null) {
    if (
      typeof value.old_price !== "number" ||
      !Number.isFinite(value.old_price)
    ) {
      return invalidPayload();
    }
    oldPrice = value.old_price;
  }
  return {
    id,
    group_id: optionalInt(value.group_id),
    category_id: optionalInt(value.category_id),
    commands,
    name: value.name,
    price: value.price,
    old_price: oldPrice,
    description: optionalString(value.description),
    image: optionalString(value.image),
    is_hidden: parseBoolean(value.is_hidden),
  };
}

function parseSaleTargets(value: unknown): SaleTarget[] {
  if (!Array.isArray(value)) return invalidPayload();
  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      !Number.isInteger(item.id)
    ) {
      return invalidPayload();
    }
    return { id: item.id };
  });
}

function parseSale(value: unknown): Sale {
  if (!isRecord(value)) return invalidPayload();
  if (typeof value.id !== "number" || !Number.isInteger(value.id))
    return invalidPayload();
  if (typeof value.name !== "string") return invalidPayload();
  if (
    typeof value.sale !== "number" ||
    !Number.isInteger(value.sale) ||
    value.sale < 1 ||
    value.sale > 100
  ) {
    return invalidPayload();
  }
  return {
    id: value.id,
    name: value.name,
    sale: value.sale,
    products: parseSaleTargets(value.products),
  };
}

function parseCoupon(value: unknown): Coupon {
  if (!isRecord(value) || typeof value.code !== "string")
    return invalidPayload();
  const sale = parseSale({
    id: 0,
    name: "",
    sale: value.sale,
    products: value.products,
  });
  return { code: value.code, sale: sale.sale, products: sale.products };
}

function publicProduct(
  product: ShopProductRaw,
  sales: readonly Sale[],
): PublicProduct {
  const pricing = priceProduct(product, sales);
  const image = product.image ?? "";
  return {
    cosmetics: extractCosmetics(product.commands),
    category_id: product.category_id,
    category_name: null,
    id: product.id,
    group_id: product.group_id,
    name: product.name,
    ...pricing,
    description: cleanDescription(product.description),
    image: image.startsWith("https://") ? image : null,
  };
}

/** Каталог, промокоды и оформление заказа EasyDonate. */
export class ShopService {
  private readonly client: EasyDonateClient;
  private readonly catalogCache = new ShopCache<PublicProduct[]>(
    CATALOG_TTL_MS,
  );
  private readonly categoryCache = new ShopCache<Map<number, string>>(
    CATEGORY_TTL_MS,
  );
  private readonly couponCache = new ShopCache<Map<string, Coupon>>(
    COUPON_TTL_MS,
  );

  constructor(private readonly settings: Settings) {
    this.client = new EasyDonateClient(settings.shopKey);
  }

  private async activeRows(resource: string): Promise<unknown[]> {
    const response = await this.client.read(resource, { where_active: "true" });
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`EasyDonate HTTP ${response.status}`);
    const data: unknown = await response.json();
    if (
      !isRecord(data) ||
      data.success !== true ||
      !Array.isArray(data.response)
    ) {
      throw new Error("Invalid promotion data");
    }
    return data.response;
  }

  private async loadSales(): Promise<Sale[]> {
    const rows = await this.activeRows("massSales");
    return rows.map(parseSale);
  }

  private async loadCoupons(): Promise<Map<string, Coupon>> {
    const rows = await this.activeRows("coupons");
    const coupons = new Map<string, Coupon>();
    for (const row of rows) {
      const coupon = parseCoupon(row);
      coupons.set(coupon.code.toUpperCase(), coupon);
    }
    return coupons;
  }

  private async loadCatalog(): Promise<PublicProduct[]> {
    if (!this.settings.shopKey || !this.settings.shopServerId) {
      throw new ShopConfigurationError();
    }
    const response = await this.client.read("products", {
      server_id: this.settings.shopServerId,
    });
    if (!response.ok) throw new Error(`EasyDonate HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (
      !isRecord(payload) ||
      payload.success !== true ||
      !Array.isArray(payload.response)
    ) {
      throw new Error("Invalid catalog");
    }
    const products = payload.response.map(parseProduct);
    const sales = await this.loadSales();
    return products
      .filter((product) => !product.is_hidden)
      .map((product) => publicProduct(product, sales));
  }

  private async loadCategoryLabels(
    products: PublicProduct[],
  ): Promise<Map<number, string>> {
    const names = await this.client.storefrontNames(this.settings.shopServerId);
    const previous = this.categoryCache.peek() ?? new Map<number, string>();
    const labels = new Map<number, string>();
    for (const product of products) {
      if (product.category_id !== null && previous.has(product.category_id)) {
        labels.set(
          product.category_id,
          previous.get(product.category_id) as string,
        );
      }
    }
    for (const product of products) {
      if (product.category_id !== null && names.has(product.id)) {
        labels.set(product.category_id, names.get(product.id) as string);
      }
    }
    return labels;
  }

  async catalog(): Promise<PublicProduct[]> {
    const products = await this.catalogCache.get(() => this.loadCatalog());
    if (!products.some((product) => product.category_id !== null)) {
      return products;
    }
    const labels = await this.categoryCache.get(() =>
      this.loadCategoryLabels(products),
    );
    return products.map((product) => ({
      ...product,
      category_name:
        product.category_id !== null
          ? (labels.get(product.category_id) ?? null)
          : null,
    }));
  }

  private async quote(cart: CartInput, fresh: boolean): Promise<RawQuote> {
    const lines: [number, number | undefined][] = cart.items
      ? cart.items.map((line) => [line.product_id, line.expected_price])
      : [[cart.product_id as number, cart.expected_price]];

    const products = await this.catalogCache.get(
      () => this.loadCatalog(),
      fresh,
    );
    const byId = new Map(products.map((product) => [product.id, product]));
    const prices = new Map<number, number>();

    for (const [productId, expected] of lines) {
      const product = byId.get(productId);
      if (!product) {
        throw new CartError(404, "Товар больше недоступен. Проверь корзину.");
      }
      if (expected !== undefined && product.price !== expected) {
        throw new CartError(409, "Цена изменилась. Проверь сумму в корзине.");
      }
      prices.set(productId, toCents(product.price));
    }

    const subtotalCents = Array.from(prices.values()).reduce(
      (sum, value) => sum + value,
      0,
    );
    if (!cart.promocode) {
      return { prices, totalCents: subtotalCents, promo: null };
    }

    const coupons = await this.couponCache.get(() => this.loadCoupons(), fresh);
    const coupon = coupons.get(cart.promocode);
    if (!coupon) {
      throw new CartError(
        400,
        "Промокод не найден или срок его действия истёк.",
      );
    }
    const couponProductIds = new Set(
      coupon.products.map((target) => target.id),
    );
    const eligible = Array.from(prices.keys()).filter((id) =>
      couponProductIds.has(id),
    );
    if (eligible.length === 0) {
      throw new CartError(400, "Промокод не действует на товары в корзине.");
    }
    for (const productId of eligible) {
      const current = prices.get(productId) as number;
      prices.set(productId, applyPercent(current, coupon.sale));
    }
    const totalCents = Array.from(prices.values()).reduce(
      (sum, value) => sum + value,
      0,
    );
    if (totalCents === subtotalCents) {
      throw new CartError(400, "Промокод не уменьшает сумму заказа.");
    }
    const combined = eligible.some((id) => Boolean(byId.get(id)?.promotion));
    return {
      prices,
      totalCents,
      promo: {
        total: fromCents(totalCents),
        savings: fromCents(subtotalCents - totalCents),
        percent: coupon.sale,
        count: eligible.length,
        combined,
      },
    };
  }

  async previewPromocode(cart: CartInput): Promise<PromoResult> {
    if (!cart.promocode || !cart.items) {
      throw new CartError(400, "Укажи промокод и товары.");
    }
    const quote = await this.quote(cart, false);
    return quote.promo as PromoResult;
  }

  async checkout(order: OrderInput): Promise<{ url: string }> {
    let stage: "quote" | "payment" = "quote";
    try {
      const quote = await this.quote(order, true);
      if (
        order.expected_total !== undefined &&
        Math.round(order.expected_total * 100) !== quote.totalCents
      ) {
        throw new CartError(
          409,
          "Сумма изменилась. Проверь корзину и примени промокод заново.",
        );
      }
      stage = "payment";
      const body: Record<string, unknown> = {
        username: order.username,
        email: order.email,
        server_id: Number.parseInt(this.settings.shopServerId, 10),
        lang: "ru",
        products: Array.from(quote.prices.keys()).map((id) => ({
          id,
          quantity: 1,
        })),
      };
      if (order.promocode) body.promocode = order.promocode;

      const response = await this.client.createPayment(body);
      if (response.status === 400) {
        throw new CartError(
          400,
          "EasyDonate отклонил заказ. Проверь промокод, ник и почту.",
        );
      }
      if (response.status === 429) {
        throw new CartError(
          429,
          "EasyDonate временно ограничил создание платежей. Попробуй чуть позже.",
        );
      }
      if (!response.ok) throw new Error(`EasyDonate HTTP ${response.status}`);
      const payload: unknown = await response.json();
      const url =
        isRecord(payload) && isRecord(payload.data)
          ? payload.data.url
          : undefined;
      if (
        !isRecord(payload) ||
        payload.success !== true ||
        typeof url !== "string"
      ) {
        throw new Error("Invalid payment");
      }
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        throw new Error("Invalid payment URL");
      }
      const host = parsed.hostname || "";
      if (
        parsed.protocol !== "https:" ||
        !(host === "easydonate.ru" || host.endsWith(".easydonate.ru"))
      ) {
        throw new Error("Invalid payment URL");
      }
      return { url };
    } catch (error) {
      if (isCartError(error)) throw error;
      console.warn(
        `EasyDonate checkout stage=${stage} error=${
          error instanceof Error ? error.name : typeof error
        }`,
      );
      if (stage === "quote") {
        throw new CartError(
          503,
          "Не удалось проверить цены в EasyDonate. Попробуй позже.",
        );
      }
      throw new CartError(
        503,
        "Не удалось получить ссылку на оплату. Попробуй позже.",
      );
    }
  }

  resetCaches(): void {
    this.catalogCache.reset();
    this.categoryCache.reset();
    this.couponCache.reset();
  }
}

export function getShopService(): ShopService {
  return singleton("service:shop", () => new ShopService(getSettings()));
}
