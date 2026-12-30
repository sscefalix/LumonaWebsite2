import { HttpError } from "../../core/http/errors";
import { isRecord } from "../../core/validation";
import type { CartInput, CartLineInput, OrderInput } from "./shop.types";

function invalid(): never {
  throw new HttpError(422, "Invalid request body");
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function parsePositiveInt(value: unknown): number {
  if (!isInt(value) || value <= 0) return invalid();
  return value;
}

function parseOptionalNumber(value: unknown, min = 0): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isFiniteNumber(value) || value < min) return invalid();
  return value;
}

function parseCartFields(payload: unknown): CartInput {
  if (!isRecord(payload)) return invalid();

  let items: CartLineInput[] | undefined;
  if (payload.items !== undefined && payload.items !== null) {
    if (!Array.isArray(payload.items)) return invalid();
    if (payload.items.length < 1 || payload.items.length > 10) return invalid();
    const parsed: CartLineInput[] = [];
    const seen = new Set<number>();
    for (const rawLine of payload.items) {
      if (!isRecord(rawLine)) return invalid();
      const productId = parsePositiveInt(rawLine.product_id);
      if (seen.has(productId)) return invalid();
      seen.add(productId);
      if (
        !isFiniteNumber(rawLine.expected_price) ||
        rawLine.expected_price < 0
      ) {
        return invalid();
      }
      parsed.push({
        product_id: productId,
        expected_price: rawLine.expected_price,
      });
    }
    items = parsed;
  }

  let productId: number | undefined;
  if (payload.product_id !== undefined && payload.product_id !== null) {
    productId = parsePositiveInt(payload.product_id);
  }
  if ((items === undefined) === (productId === undefined)) return invalid();

  let promocode: string | undefined;
  const rawPromocode = payload.promocode;
  if (rawPromocode !== undefined && rawPromocode !== null) {
    if (typeof rawPromocode !== "string") return invalid();
    const normalized = rawPromocode.trim().toUpperCase();
    if (normalized) {
      if (!/^[A-Z0-9]{2,16}$/.test(normalized)) return invalid();
      promocode = normalized;
    }
  }

  const expectedPrice = parseOptionalNumber(payload.expected_price);
  return {
    ...(items !== undefined ? { items } : {}),
    ...(productId !== undefined ? { product_id: productId } : {}),
    ...(promocode !== undefined ? { promocode } : {}),
    ...(expectedPrice !== undefined ? { expected_price: expectedPrice } : {}),
  };
}

export function parseCart(payload: unknown): CartInput {
  return parseCartFields(payload);
}

export function parseOrder(payload: unknown): OrderInput {
  if (!isRecord(payload)) return invalid();
  const cart = parseCartFields(payload);

  const username = payload.username;
  if (typeof username !== "string" || !/^[a-zA-Z0-9_]{1,32}$/.test(username)) {
    return invalid();
  }
  const email = payload.email;
  if (
    typeof email !== "string" ||
    email.length < 5 ||
    email.length > 128 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
  ) {
    return invalid();
  }

  let expectedTotal: number | undefined;
  const rawTotal = payload.expected_total;
  if (rawTotal !== undefined && rawTotal !== null) {
    if (!isFiniteNumber(rawTotal) || rawTotal < 0) return invalid();
    if (Math.abs(rawTotal * 100 - Math.round(rawTotal * 100)) > 1e-6) {
      return invalid();
    }
    expectedTotal = rawTotal;
  }

  return {
    ...cart,
    username,
    email,
    ...(expectedTotal !== undefined ? { expected_total: expectedTotal } : {}),
  };
}
