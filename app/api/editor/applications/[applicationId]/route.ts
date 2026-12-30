import type { NextRequest } from "next/server";
import { runApi } from "../../../../../server/core/http/handler";
import { patchEditorApplication } from "../../../../../server/http/endpoints/editor.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ applicationId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const { applicationId } = await context.params;
  return runApi(() => patchEditorApplication(request, applicationId));
}
