import { runApi } from "../../../../server/core/http/handler";
import { getShopProducts } from "../../../../server/http/endpoints/shop.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return runApi(() => getShopProducts());
}
