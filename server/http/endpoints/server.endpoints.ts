import type { NextRequest } from "next/server";
import { getActivityService } from "../../modules/activity/activity.service";
import { getOnlineService } from "../../modules/online/online.service";
import { HttpError } from "../../core/http/errors";
import {
  apiError,
  apiResponse,
  NO_STORE_HEADERS,
} from "../../core/http/response";
import { getVerifyService } from "../../modules/verify/verify.service";
import { getBankService } from "../../modules/bank/bank.service";
import { getModerationService } from "../../modules/moderation/moderation.service";
import { getAuthService } from "../../modules/auth/auth.service";
import {
  getWardrobeService,
  parseWardrobeChange,
} from "../../modules/wardrobe/wardrobe.service";
import { readJsonBody } from "../../core/http/request";
import { isRecord } from "../../core/validation";

export async function getServerOnline(): Promise<Response> {
  const data = await getOnlineService().getOnlineStatus();
  if (!data) return apiError(503, "Сервер сейчас недоступен");
  return apiResponse({ data });
}

export function getLeaderboard(): Response {
  return apiResponse({
    data: getActivityService().leaderboard(),
    headers: { "Cache-Control": "public, max-age=60" },
  });
}

export function getMeActivity(request: NextRequest): Response {
  const user = getAuthService().requireUser(request);
  const link = getVerifyService().getLink(user.discord_id);
  if (!link) throw new HttpError(404, "Minecraft не привязан");
  return apiResponse({
    data: getActivityService().summaryFor(user.discord_id, link.player),
    headers: NO_STORE_HEADERS,
  });
}

export function getMeVerify(request: NextRequest): Response {
  const user = getAuthService().requireUser(request);
  const minecraft = getVerifyService().linkDto(user.discord_id);
  return apiResponse({
    data: { linked: minecraft !== null, minecraft },
    headers: NO_STORE_HEADERS,
  });
}

export async function postMeVerify(request: NextRequest): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const body = await readJsonBody(request, 1024);
  const rawCode = isRecord(body) ? body.code : undefined;
  if (typeof rawCode !== "string" || !rawCode.trim()) {
    return apiError(
      400,
      "Введи код, который показывает сервер при входе на Lumona",
      { headers: NO_STORE_HEADERS },
    );
  }
  const code = rawCode.trim();
  if (code.length > 64) {
    return apiError(
      400,
      "Код слишком длинный — проверь, что скопировал его целиком",
      { headers: NO_STORE_HEADERS },
    );
  }
  const data = await getVerifyService().submitVerifyCode(user.discord_id, code);
  return apiResponse({ data, headers: NO_STORE_HEADERS });
}

export function getMeBank(request: NextRequest): Response {
  const user = getAuthService().requireUser(request);
  return apiResponse({
    data: getBankService().bankState(user.id),
    headers: NO_STORE_HEADERS,
  });
}

export async function postMeBankCard(request: NextRequest): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const body = await readJsonBody(request, 1024);
  const kind = isRecord(body) ? body.kind : undefined;
  return apiResponse({
    data: getBankService().issueCard(user, kind),
    headers: NO_STORE_HEADERS,
  });
}

export async function postMeBankMain(request: NextRequest): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const body = await readJsonBody(request, 1024);
  const id = isRecord(body) ? body.id : undefined;
  return apiResponse({
    data: getBankService().setMainCard(user, id),
    headers: NO_STORE_HEADERS,
  });
}

export async function postMeBankTransfer(
  request: NextRequest,
): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const body = await readJsonBody(request, 1024);
  const record = isRecord(body) ? body : {};
  return apiResponse({
    data: getBankService().transfer(
      user,
      record.fromId,
      record.toId,
      record.amount,
    ),
    headers: NO_STORE_HEADERS,
  });
}

export async function postMeBankTransferExternal(
  request: NextRequest,
): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const body = await readJsonBody(request, 1024);
  const record = isRecord(body) ? body : {};
  return apiResponse({
    data: getBankService().transferExternal(
      user,
      record.fromId,
      record.number,
      record.amount,
    ),
    headers: NO_STORE_HEADERS,
  });
}

export function getMeBankLookup(request: NextRequest): Response {
  const user = getAuthService().requireUser(request);
  const number = request.nextUrl.searchParams.get("number") ?? "";
  const data = getBankService().lookupCard(user, number);
  return apiResponse({
    data: data ?? undefined,
    headers: NO_STORE_HEADERS,
  });
}

export async function getMePunishments(
  request: NextRequest,
): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const link = getVerifyService().getLink(user.discord_id);
  const player = link?.player.trim() ?? "";
  if (!player) {
    return apiError(403, "Сначала привяжи Minecraft", {
      headers: NO_STORE_HEADERS,
    });
  }
  const data = await getModerationService().playerPunishments(player);
  if (!data) {
    return apiError(503, "Плагин модерации сейчас недоступен", {
      headers: NO_STORE_HEADERS,
    });
  }
  return apiResponse({ data, headers: NO_STORE_HEADERS });
}

export function getMeWardrobe(request: NextRequest): Response {
  const user = getAuthService().requireUser(request);
  return apiResponse({
    data: getWardrobeService().read(user),
    headers: NO_STORE_HEADERS,
  });
}

export async function putMeWardrobe(request: NextRequest): Promise<Response> {
  const user = getAuthService().requireUser(request);
  const body = await readJsonBody(request, 64 * 1024);
  const change = parseWardrobeChange(body);
  return apiResponse({
    data: getWardrobeService().write(user, change),
    headers: NO_STORE_HEADERS,
  });
}
