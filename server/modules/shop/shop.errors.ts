/** Ошибка бизнес-логики магазина с HTTP-статусом для ответа API. */
export class CartError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "CartError";
  }
}

export function isCartError(error: unknown): error is CartError {
  return (
    error instanceof CartError ||
    (error instanceof Error &&
      error.name === "CartError" &&
      typeof (error as { status?: unknown }).status === "number")
  );
}

export class ShopConfigurationError extends Error {
  constructor(message = "EasyDonate is not configured") {
    super(message);
    this.name = "ShopConfigurationError";
  }
}
