export type ApiResponseOptions = {
  ok?: boolean;
  statusCode?: number;
  message?: string | null;
  data?: unknown;
  headers?: Record<string, string>;
};

/** Единый конверт API: {ok, status_code, message?, data?}. */
export function apiResponse({
  ok = true,
  statusCode = 200,
  message,
  data,
  headers,
}: ApiResponseOptions = {}): Response {
  const payload: Record<string, unknown> = { ok, status_code: statusCode };
  if (message !== null && message !== undefined) payload.message = message;
  if (data !== null && data !== undefined) payload.data = data;
  return Response.json(payload, {
    status: statusCode,
    headers: headers ?? {},
  });
}

export function apiError(
  statusCode: number,
  message: string,
  options: { data?: unknown; headers?: Record<string, string> } = {},
): Response {
  return apiResponse({
    ok: false,
    statusCode,
    message,
    data: options.data,
    headers: options.headers,
  });
}

export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store",
};
