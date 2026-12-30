import type { NextRequest } from "next/server";
import { HttpError } from "./errors";

/** Чтение JSON-тела с проверкой Content-Type, UTF-8 и лимита размера. */
export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<unknown> {
  const contentType = (request.headers.get("content-type") ?? "")
    .split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    throw new HttpError(415, "Expected application/json");
  }

  const contentLength = request.headers.get("content-length") ?? "";
  if (/^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    throw new HttpError(413, "Request is too large");
  }

  const body = Buffer.from(await request.arrayBuffer());
  if (body.byteLength > maxBytes) {
    throw new HttpError(413, "Request is too large");
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(body);
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}

export function clientAddress(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

export function isHttpsRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === "https";
  return request.nextUrl.protocol === "https:";
}
