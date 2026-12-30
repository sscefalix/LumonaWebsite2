import { runApi } from "../../../../server/core/http/handler";
import { getPlayer } from "../../../../server/http/endpoints/content.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ player: string }> };

export async function GET(_request: Request, context: Context) {
  const { player } = await context.params;
  return runApi(() => getPlayer(decodeURIComponent(player)));
}
