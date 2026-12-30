import { isHttpError } from "./errors";
import { apiError } from "./response";

/** Обработчик эндпоинта: исключения превращаются в ответы единого конверта. */
export async function runApi(
  handler: () => Response | Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (isHttpError(error)) {
      return apiError(error.status, error.message, {
        data: error.data,
        headers: error.headers,
      });
    }
    console.error("Unhandled API error:", error);
    return apiError(500, "Internal Server Error");
  }
}

export function methodNotAllowed(): Response {
  return apiError(405, "Method Not Allowed");
}
