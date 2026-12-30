import { runApi } from "../../../../server/core/http/handler";
import { postAuthLogout } from "../../../../server/http/endpoints/auth.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  return runApi(() => postAuthLogout());
}
