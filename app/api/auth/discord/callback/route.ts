import type { NextRequest } from "next/server";
import { runApi } from "../../../../../server/core/http/handler";
import { getDiscordCallback } from "../../../../../server/http/endpoints/auth.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getDiscordCallback(request));
}
