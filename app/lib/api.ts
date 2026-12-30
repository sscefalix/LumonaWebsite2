export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.message) return error.message;
  return "Что-то пошло не так. Попробуй ещё раз.";
}

/** Запрос к API, распаковывающий единый конверт {ok, status_code, data?}. */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
  });
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (isObject(payload) && payload.ok === false) {
    const message =
      typeof payload.message === "string"
        ? payload.message
        : "Что-то пошло не так. Попробуй ещё раз.";
    throw new ApiError(response.status, message);
  }
  if (!response.ok) {
    const message =
      isObject(payload) && typeof payload.message === "string"
        ? payload.message
        : "Что-то пошло не так. Попробуй ещё раз.";
    throw new ApiError(response.status, message);
  }
  if (isObject(payload) && "ok" in payload && payload.ok === true) {
    return ("data" in payload ? payload.data : null) as T;
  }
  return payload as T;
}

/** Запрос с JSON-телом. */
export function apiSend<T>(
  path: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  return apiFetch<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
