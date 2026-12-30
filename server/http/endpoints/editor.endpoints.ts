import { NextResponse, type NextRequest } from "next/server";
import { getSettings } from "../../config";
import { HttpError } from "../../core/http/errors";
import {
  clientAddress,
  isHttpsRequest,
  readJsonBody,
} from "../../core/http/request";
import {
  apiError,
  apiResponse,
  NO_STORE_HEADERS,
} from "../../core/http/response";
import {
  EDITOR_COOKIE,
  EDITOR_SESSION_MAX_AGE,
  createEditorToken,
  passwordsMatch,
} from "../../core/security/tokens";
import { isRecord } from "../../core/validation";
import {
  getApplicationsService,
  isApplicationId,
  type ApplicationStatus,
} from "../../modules/applications/applications.service";
import { getContentService } from "./content.endpoints";
import { readEntryDraft } from "../../modules/content/content.validation";
import { getEditorService } from "../../modules/editor/editor.service";

function jsonEnvelope(data: unknown): Record<string, unknown> {
  return { ok: true, status_code: 200, data };
}

export function getEditorSession(request: NextRequest): Response {
  const editor = getEditorService();
  return apiResponse({
    data: {
      configured: editor.configured,
      authenticated: editor.isAuthenticated(request),
    },
    headers: NO_STORE_HEADERS,
  });
}

export async function postEditorSession(
  request: NextRequest,
): Promise<Response> {
  const editor = getEditorService();
  if (!editor.configured) {
    return apiError(503, "Editor is not configured", {
      headers: NO_STORE_HEADERS,
    });
  }
  const body = await readJsonBody(request, 2048);
  const password = isRecord(body) ? body.password : undefined;
  if (typeof password !== "string") {
    return apiError(400, "Password is required", {
      headers: NO_STORE_HEADERS,
    });
  }

  const address = clientAddress(request);
  editor.ensureAllowed(address);
  const settings = getSettings();
  if (!passwordsMatch(settings.adminPassword, password)) {
    editor.registerFailure(address);
    return apiError(401, "Incorrect editor password", {
      headers: NO_STORE_HEADERS,
    });
  }
  editor.clearFailures(address);

  const token = createEditorToken(settings.adminPassword);
  const response = NextResponse.json(
    jsonEnvelope({ configured: true, authenticated: true }),
    { status: 200, headers: NO_STORE_HEADERS },
  );
  response.cookies.set(EDITOR_COOKIE, token, {
    maxAge: EDITOR_SESSION_MAX_AGE,
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "strict",
    path: "/",
  });
  return response;
}

export function deleteEditorSession(): Response {
  const configured = getEditorService().configured;
  const response = NextResponse.json(
    jsonEnvelope({ configured, authenticated: false }),
    { status: 200, headers: NO_STORE_HEADERS },
  );
  if (configured) {
    response.cookies.set(EDITOR_COOKIE, "", {
      maxAge: 0,
      httpOnly: true,
      sameSite: "strict",
      path: "/",
    });
  }
  return response;
}

export function getEditorContent(request: NextRequest): Promise<Response> {
  getEditorService().requireEditor(request);
  return getContentService()
    .editorContent()
    .then((data) => apiResponse({ data, headers: NO_STORE_HEADERS }));
}

export async function putEditorContent(
  request: NextRequest,
): Promise<Response> {
  getEditorService().requireEditor(request);
  const body = await readJsonBody(request, 105 * 1024);
  const { kind, entry } = readEntryDraft(body);
  const saved = await getContentService().writeEntry(kind, entry);
  return apiResponse({ data: saved, headers: NO_STORE_HEADERS });
}

export function getEditorApplications(request: NextRequest): Response {
  getEditorService().requireEditor(request);
  return apiResponse({
    data: getApplicationsService().listApplications(),
    headers: NO_STORE_HEADERS,
  });
}

export async function patchEditorApplication(
  request: NextRequest,
  applicationId: string,
): Promise<Response> {
  getEditorService().requireEditor(request);
  if (!isApplicationId(applicationId)) {
    return apiError(404, "Application not found", {
      headers: NO_STORE_HEADERS,
    });
  }
  const body = await readJsonBody(request, 512);
  const status = isRecord(body) ? body.status : undefined;
  const revision = isRecord(body) ? body.revision : undefined;
  if (
    (status !== "approved" && status !== "rejected") ||
    typeof revision !== "number" ||
    !Number.isInteger(revision) ||
    revision < 0
  ) {
    return apiError(400, "Invalid application review", {
      headers: NO_STORE_HEADERS,
    });
  }
  const data = getApplicationsService().reviewApplication(
    applicationId,
    status as ApplicationStatus,
    revision,
  );
  return apiResponse({ data, headers: NO_STORE_HEADERS });
}

export { HttpError };
