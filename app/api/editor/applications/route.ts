import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import { getEditorApplications } from "../../../../server/http/endpoints/editor.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getEditorApplications(request));
}
