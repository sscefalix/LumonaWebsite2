import type { NextRequest } from "next/server";
import { runApi } from "../../../../server/core/http/handler";
import {
  getEditorContent,
  putEditorContent,
} from "../../../../server/http/endpoints/editor.endpoints";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return runApi(() => getEditorContent(request));
}

export async function PUT(request: NextRequest) {
  return runApi(() => putEditorContent(request));
}
