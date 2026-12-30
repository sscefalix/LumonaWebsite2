/** Ошибка HTTP-слоя, преобразуемая в единый конверт API. */
export class HttpError extends Error {
  readonly status: number;
  readonly data?: unknown;
  readonly headers?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    options: { data?: unknown; headers?: Record<string, string> } = {},
  ) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.data = options.data;
    this.headers = options.headers;
  }
}

/**
 * Проверка ошибки HTTP-слоя, устойчивая к дублированию модулей в чанках Next.js.
 */
export function isHttpError(error: unknown): error is HttpError {
  if (error instanceof HttpError) return true;
  return (
    error instanceof Error &&
    error.name === "HttpError" &&
    typeof (error as { status?: unknown }).status === "number"
  );
}
