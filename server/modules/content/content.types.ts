import type { StaffRoleKey } from "./content.constants";

export type ContentKind = "article" | "member";

export type ArticleSection = {
  heading: string;
  text: string;
};

export type ArticleEntry = {
  id: string;
  revision: number;
  published: boolean;
  title: string;
  category: string;
  summary: string;
  sections: ArticleSection[];
};

export type MemberEntry = {
  id: string;
  revision: number;
  published: boolean;
  role: StaffRoleKey;
  name: string;
  position: string;
  description: string;
};

export type ContentEntry = ArticleEntry | MemberEntry;

export type WikiSummary = Omit<ArticleEntry, "sections">;

export type ContentRow = {
  kind: ContentKind;
  id: string;
  revision: number;
  public: number;
  body: string;
};

export type EntryDraft = ArticleEntry | MemberEntry;

export function entryBody(entry: EntryDraft): string {
  const content: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry)) {
    if (key === "id" || key === "revision" || key === "published") continue;
    content[key] = value;
  }
  return JSON.stringify(content);
}
