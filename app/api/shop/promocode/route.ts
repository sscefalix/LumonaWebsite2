import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import { postShopPromocode } from "../../../../server/http/endpoints/shop.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return runApi(() => postShopPromocode(request));
}
