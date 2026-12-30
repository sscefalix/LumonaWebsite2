import { CartError } from "./shop.errors";
import { parseStorefrontNames, type StorefrontNames } from "./shop.storefront";

const SHOP_API = "https://easydonate.ru/api/v3/shop";
const PAYMENT_API = "https://api.easydonate.ru/v0/payments/create";
const STOREFRONT_URL = "https://lumona.easydonate.ru/";
const READ_TIMEOUT_MS = 6000;
const PAYMENT_TIMEOUT_MS = 10_000;
const MIN_READ_INTERVAL_MS = 1050;
const RATE_LIMIT_MESSAGE =
  "EasyDonate временно ограничил запросы. Подожди немного и попробуй снова.";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** HTTP-клиент EasyDonate v3 с общим лимитом запросов на чтение. */
export class EasyDonateClient {
  private nextReadAt = 0;
  private queue: Promise<void> = Promise.resolve();
  private readIntervalMs = MIN_READ_INTERVAL_MS;

  constructor(private readonly shopKey: string) {}

  /** Последовательный доступ к API чтения (не чаще одного запроса в интервал). */
  async read(
    resource: string,
    params: Record<string, string>,
  ): Promise<Response> {
    let release: () => void = () => {};
    const previous = this.queue;
    this.queue = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      const url = `${SHOP_API}/${resource}?${new URLSearchParams(params).toString()}`;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const delay = this.nextReadAt - performance.now();
        if (delay > 3000) break;
        if (delay > 0) await sleep(delay);
        this.nextReadAt = performance.now() + this.readIntervalMs;
        const response = await fetch(url, {
          headers: { "Shop-Key": this.shopKey },
          cache: "no-store",
          signal: AbortSignal.timeout(READ_TIMEOUT_MS),
        });
        if (response.status !== 429) return response;
        const retryHeader = (response.headers.get("retry-after") ?? "").trim();
        const retrySeconds = /^\d+$/.test(retryHeader)
          ? Number.parseInt(retryHeader, 10)
          : 0;
        const seconds = Math.max(this.readIntervalMs / 1000, retrySeconds);
        this.nextReadAt = performance.now() + seconds * 1000;
        if (attempt > 0 || seconds > 3) break;
      }
      throw new CartError(429, RATE_LIMIT_MESSAGE);
    } finally {
      release();
    }
  }

  async createPayment(body: Record<string, unknown>): Promise<Response> {
    return fetch(PAYMENT_API, {
      method: "POST",
      headers: {
        "X-Shop-Key": this.shopKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(PAYMENT_TIMEOUT_MS),
    });
  }

  /** Публичные названия категорий из витрины; при недоступности — пустая карта. */
  async storefrontNames(serverId: string): Promise<StorefrontNames> {
    try {
      const response = await fetch(STOREFRONT_URL, {
        method: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          "X-AJAX-HANDLER": "Shop::onLoadShop",
          "X-AJAX-PARTIALS": "shop",
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ server_id: serverId }).toString(),
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = (await response.json()) as {
        __ajax?: { ops?: unknown };
      };
      const ops = payload.__ajax?.ops;
      if (!Array.isArray(ops)) throw new Error("Invalid storefront response");
      for (const op of ops) {
        if (
          typeof op === "object" &&
          op !== null &&
          (op as { op?: unknown }).op === "partial" &&
          (op as { name?: unknown }).name === "shop" &&
          typeof (op as { html?: unknown }).html === "string"
        ) {
          return parseStorefrontNames((op as { html: string }).html);
        }
      }
      return new Map();
    } catch {
      console.warn("EasyDonate storefront category names unavailable");
      return new Map();
    }
  }
}
