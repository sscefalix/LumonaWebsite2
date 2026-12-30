import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import {
  getMeWardrobe,
  putMeWardrobe,
} from "../../../../server/http/endpoints/server.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getMeWardrobe(request));
}

export async function PUT(request: NextRequest) {
  return runApi(() => putMeWardrobe(request));
}
