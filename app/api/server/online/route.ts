import { runApi } from "../../../../server/core/http/handler";
import { getServerOnline } from "../../../../server/http/endpoints/server.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return runApi(() => getServerOnline());
}
