import { HttpError } from "../../core/http/errors";
import type { ContentRepository } from "./content.repository";
import {
  entryBody,
  type ArticleEntry,
  type ContentEntry,
  type ContentKind,
  type ContentRow,
  type EntryDraft,
  type MemberEntry,
  type WikiSummary,
} from "./content.types";

function entryFromRow(row: ContentRow): ContentEntry {
  let body: unknown;
  try {
    body = JSON.parse(row.body);
  } catch {
    body = {};
  }
  const base =
    typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  return {
    ...base,
    id: row.id,
    revision: row.revision,
    published: row.public === 1,
  } as ContentEntry;
}

export class ContentService {
  constructor(private readonly repository: ContentRepository) {}

  async listEntries(
    kind: ContentKind,
    includeDrafts = false,
  ): Promise<ContentEntry[]> {
    return this.repository
      .list(kind, includeDrafts)
      .map((row) => entryFromRow(row));
  }

  async listStaff(): Promise<MemberEntry[]> {
    return (await this.listEntries("member")) as MemberEntry[];
  }

  async listWiki(): Promise<WikiSummary[]> {
    return ((await this.listEntries("article")) as ArticleEntry[]).map(
      ({ sections: _sections, ...summary }) => summary,
    );
  }

  async getArticle(slug: string): Promise<ArticleEntry> {
    const row = this.repository.findPublishedArticle(slug);
    if (!row) throw new HttpError(404, "Wiki article not found");
    return entryFromRow(row) as ArticleEntry;
  }

  async editorContent(): Promise<{
    articles: ArticleEntry[];
    members: MemberEntry[];
  }> {
    return {
      articles: (await this.listEntries("article", true)) as ArticleEntry[],
      members: (await this.listEntries("member", true)) as MemberEntry[],
    };
  }

  async writeEntry(kind: ContentKind, entry: EntryDraft): Promise<EntryDraft> {
    const visible = entry.published ? 1 : 0;
    const body = entryBody(entry);
    let newRevision: number;
    let expectedRevision: number;
    let changes: number;

    if (entry.revision === 0) {
      newRevision = 1;
      expectedRevision = 1;
      changes = this.repository.insertIfAbsent({
        kind,
        id: entry.id,
        revision: 1,
        visible,
        body,
      });
    } else {
      newRevision = entry.revision + 1;
      expectedRevision = entry.revision + 1;
      changes = this.repository.updateIfRevision({
        kind,
        id: entry.id,
        revision: entry.revision,
        visible,
        body,
      });
    }

    if (changes === 0) {
      const existing = this.repository.find(kind, entry.id);
      if (
        !existing ||
        existing.revision !== expectedRevision ||
        existing.public !== visible ||
        existing.body !== body
      ) {
        throw new HttpError(409, "Content changed since it was opened");
      }
    }

    return { ...entry, revision: newRevision };
  }
}
