import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import {
  deleteEditorSession,
  getEditorSession,
  postEditorSession,
} from "../../../../server/http/endpoints/editor.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getEditorSession(request));
}

export async function POST(request: NextRequest) {
  return runApi(() => postEditorSession(request));
}

export async function DELETE() {
  return runApi(() => deleteEditorSession());
}
