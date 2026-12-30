import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import {
  getMeVerify,
  postMeVerify,
} from "../../../../server/http/endpoints/server.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getMeVerify(request));
}

export async function POST(request: NextRequest) {
  return runApi(() => postMeVerify(request));
}
