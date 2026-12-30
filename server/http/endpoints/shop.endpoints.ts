import type { NextRequest } from "next/server";
import { getSettings } from "../../config";
import { readJsonBody } from "../../core/http/request";
import {
  apiError,
  apiResponse,
  NO_STORE_HEADERS,
} from "../../core/http/response";
import { getShopCallbackService } from "../../modules/shop/shop.callback.service";
import { isCartError } from "../../modules/shop/shop.errors";
import { getShopService } from "../../modules/shop/shop.service";
import { parseCart, parseOrder } from "../../modules/shop/shop.validation";

export async function getShopProducts(): Promise<Response> {
  try {
    return apiResponse({ data: await getShopService().catalog() });
  } catch (error) {
    if (isCartError(error)) return apiError(error.status, error.message);
    return apiError(503, "Магазин временно недоступен.");
  }
}

export async function postShopPromocode(
  request: NextRequest,
): Promise<Response> {
  const body = await readJsonBody(request, 64 * 1024);
  const cart = parseCart(body);
  try {
    const data = await getShopService().previewPromocode(cart);
    return apiResponse({ data, headers: NO_STORE_HEADERS });
  } catch (error) {
    if (isCartError(error)) return apiError(error.status, error.message);
    return apiError(503, "Не удалось проверить промокод. Попробуй позже.");
  }
}

export async function postShopCheckout(
  request: NextRequest,
): Promise<Response> {
  const body = await readJsonBody(request, 64 * 1024);
  const order = parseOrder(body);
  try {
    const data = await getShopService().checkout(order);
    return apiResponse({ data, headers: NO_STORE_HEADERS });
  } catch (error) {
    if (isCartError(error)) return apiError(error.status, error.message);
    return apiError(
      503,
      "Не удалось получить ссылку на оплату. Попробуй позже.",
    );
  }
}

export async function postShopCallback(
  request: NextRequest,
): Promise<Response> {
  if (!getSettings().callbackConfigured) {
    return apiError(503, "EasyDonate is not configured");
  }
  const body = await readJsonBody(request, 1024 * 1024);
  const result = getShopCallbackService().process(body);
  if (result.status === "invalid") {
    return apiError(400, "Invalid payment notification");
  }
  if (result.status === "forbidden") {
    return apiError(403, "Invalid payment notification");
  }
  if (result.status === "conflict") {
    return apiError(409, "Payment ID conflict");
  }
  return apiResponse();
}
