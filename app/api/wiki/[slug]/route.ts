import { runApi } from "../../../../server/core/http/handler";
import { getWikiArticle } from "../../../../server/http/endpoints/content.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: Context) {
  const { slug } = await context.params;
  return runApi(() => getWikiArticle(slug));
}
