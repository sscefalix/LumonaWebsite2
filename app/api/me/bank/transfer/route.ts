import type { NextRequest } from "next/server";
import { runApi } from "../../../../../server/core/http/handler";
import { postMeBankTransfer } from "../../../../../server/http/endpoints/server.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return runApi(() => postMeBankTransfer(request));
}
