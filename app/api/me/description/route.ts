import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import { putMeDescription } from "../../../../server/http/endpoints/auth.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  return runApi(() => putMeDescription(request));
}
