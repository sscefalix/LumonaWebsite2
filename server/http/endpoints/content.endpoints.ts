import { getDatabase } from "../../core/db";
import { apiResponse } from "../../core/http/response";
import { ContentRepository } from "../../modules/content/content.repository";
import { ContentService } from "../../modules/content/content.service";
import { getProfileService } from "../../modules/profile/profile.service";
import { singleton } from "../../core/globals";

export function getContentService(): ContentService {
  return singleton(
    "service:content",
    () => new ContentService(new ContentRepository(getDatabase())),
  );
}

export async function getStaff(): Promise<Response> {
  return apiResponse({ data: await getContentService().listStaff() });
}

export async function getWiki(): Promise<Response> {
  return apiResponse({ data: await getContentService().listWiki() });
}

export async function getWikiArticle(slug: string): Promise<Response> {
  return apiResponse({ data: await getContentService().getArticle(slug) });
}

export async function getPlayer(player: string): Promise<Response> {
  return apiResponse({ data: await getProfileService().publicPlayer(player) });
}
