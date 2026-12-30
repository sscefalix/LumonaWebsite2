import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSettings } from "../../config";
import { getDatabase } from "../../core/db";
import type { Database } from "../../core/db/database";
import { singleton } from "../../core/globals";
import { isRecord } from "../../core/validation";

const MAX_IDENTIFIER = 2 ** 53 - 1;

export type PaymentCallbackProduct = {
  id: number;
  count: number;
  name: string;
};
export type PaymentNotification = {
  payment_id: number;
  shop_id: number;
  server_id: number;
  customer: string;
  cost_cents: number;
  payment_type: string;
  products: PaymentCallbackProduct[];
  updated_at: string | null;
  signature: string;
};

function parseIdentifier(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value <= 0 ||
    value > MAX_IDENTIFIER
  ) {
    return null;
  }
  return value;
}

function parseCost(value: unknown): number | null {
  let numberValue: number;
  if (typeof value === "number") {
    numberValue = value;
  } else if (typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value)) {
    numberValue = Number(value);
  } else {
    return null;
  }
  if (!Number.isFinite(numberValue) || numberValue < 0) return null;
  const scaled = numberValue * 100;
  if (Math.abs(scaled - Math.round(scaled)) > 1e-6) return null;
  const cents = Math.round(scaled);
  if (cents >= 10 ** 16) return null;
  return cents;
}

function parseNotification(value: unknown): PaymentNotification | null {
  if (!isRecord(value)) return null;
  const paymentId = parseIdentifier(value.payment_id);
  const shopId = parseIdentifier(value.shop_id);
  const server = value.server;
  const serverId = isRecord(server) ? parseIdentifier(server.id) : null;
  const customer = value.customer;
  const costCents = parseCost(value.cost);
  const paymentType = value.payment_type;
  const signature = value.signature;
  if (
    paymentId === null ||
    shopId === null ||
    serverId === null ||
    typeof customer !== "string" ||
    customer.length < 1 ||
    customer.length > 32 ||
    costCents === null ||
    typeof paymentType !== "string" ||
    paymentType.length < 1 ||
    paymentType.length > 64 ||
    typeof signature !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return null;
  }
  if (
    !Array.isArray(value.products) ||
    value.products.length < 1 ||
    value.products.length > 500
  ) {
    return null;
  }
  const products: PaymentCallbackProduct[] = [];
  for (const raw of value.products) {
    if (!isRecord(raw)) return null;
    const id = parseIdentifier(raw.id);
    const count = parseIdentifier(raw.count);
    if (
      id === null ||
      count === null ||
      typeof raw.name !== "string" ||
      raw.name.length > 512
    ) {
      return null;
    }
    products.push({ id, count, name: raw.name });
  }
  let updatedAt: string | null = null;
  if (value.updated_at !== undefined && value.updated_at !== null) {
    if (typeof value.updated_at !== "string" || value.updated_at.length > 64) {
      return null;
    }
    updatedAt = value.updated_at;
  }
  return {
    payment_id: paymentId,
    shop_id: shopId,
    server_id: serverId,
    customer,
    cost_cents: costCents,
    payment_type: paymentType,
    products,
    updated_at: updatedAt,
    signature,
  };
}

/** Строка стоимости в формате PHP-нормализации EasyDonate (90.00 → «90», 9.50 → «9.5»). */
export function callbackCostString(costCents: number): string {
  if (costCents === 0) return "0";
  if (costCents % 100 === 0) return String(costCents / 100);
  return (costCents / 100).toFixed(2).replace(/0+$/, "");
}

export function verifyNotificationSignature(
  event: PaymentNotification,
  shopKey: string,
): boolean {
  const cost = callbackCostString(event.cost_cents);
  const message = `${event.payment_id}@${cost}@${event.customer}`;
  const expected = createHmac("sha256", shopKey).update(message).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(event.signature, "hex");
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export type CallbackProcessResult =
  | { status: "ok" }
  | { status: "invalid" }
  | { status: "forbidden" }
  | { status: "conflict" };

/** Проверка и сохранение уведомления EasyDonate (идемпотентно по payment_id). */
export class ShopCallbackService {
  constructor(
    private readonly db: Database,
    private readonly settings: ReturnType<typeof getSettings>,
  ) {}

  process(rawPayload: unknown): CallbackProcessResult {
    if (!this.settings.callbackConfigured) return { status: "invalid" };
    const event = parseNotification(rawPayload);
    if (!event) return { status: "invalid" };

    if (
      !verifyNotificationSignature(event, this.settings.shopKey) ||
      String(event.shop_id) !== this.settings.shopId ||
      String(event.server_id) !== this.settings.shopServerId
    ) {
      return { status: "forbidden" };
    }

    const inserted = this.db.run(
      `INSERT INTO easydonate_payments
        (payment_id, shop_id, server_id, customer, cost_kopecks, payment_type,
         products, paid_at, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(payment_id) DO NOTHING`,
      event.payment_id,
      event.shop_id,
      event.server_id,
      event.customer,
      event.cost_cents,
      event.payment_type,
      JSON.stringify(event.products),
      event.updated_at,
      Math.floor(Date.now() / 1000),
    ).changes;

    if (inserted === 0) {
      const previous = this.db.get<{
        customer: string;
        cost_kopecks: number;
      }>(
        "SELECT customer, cost_kopecks FROM easydonate_payments WHERE payment_id = ?",
        event.payment_id,
      );
      if (
        !previous ||
        previous.customer !== event.customer ||
        previous.cost_kopecks !== event.cost_cents
      ) {
        return { status: "conflict" };
      }
    }
    return { status: "ok" };
  }
}

export function getShopCallbackService(): ShopCallbackService {
  return singleton(
    "service:shop-callback",
    () => new ShopCallbackService(getDatabase(), getSettings()),
  );
}

export function getShopCallbackConfigured(): boolean {
  return getSettings().callbackConfigured;
}
