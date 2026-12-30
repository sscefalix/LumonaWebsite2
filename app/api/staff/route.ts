import { runApi } from "../../../server/core/http/handler";
import { getStaff } from "../../../server/http/endpoints/content.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return runApi(() => getStaff());
}
