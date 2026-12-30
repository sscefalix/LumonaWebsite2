import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import { getMeActivity } from "../../../../server/http/endpoints/server.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getMeActivity(request));
}
