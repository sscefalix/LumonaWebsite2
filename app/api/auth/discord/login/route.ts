import { runApi } from "../../../../../server/core/http/handler";
import { getDiscordLogin } from "../../../../../server/http/endpoints/auth.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return runApi(() => getDiscordLogin());
}
