import type { Database } from "../../core/db/database";
import type { ContentKind, ContentRow } from "./content.types";

export class ContentRepository {
  constructor(private readonly db: Database) {}

  list(kind: ContentKind, includeDrafts: boolean): ContentRow[] {
    if (includeDrafts) {
      return this.db.all<ContentRow>(
        "SELECT kind, id, revision, public, body FROM content WHERE kind = ? ORDER BY rowid",
        kind,
      );
    }
    return this.db.all<ContentRow>(
      `SELECT kind, id, revision, public, body FROM content
       WHERE kind = ? AND public = 1 ORDER BY rowid`,
      kind,
    );
  }

  find(kind: ContentKind, id: string): ContentRow | undefined {
    return this.db.get<ContentRow>(
      `SELECT kind, id, revision, public, body FROM content
       WHERE kind = ? AND id = ?`,
      kind,
      id,
    );
  }

  findPublishedArticle(id: string): ContentRow | undefined {
    return this.db.get<ContentRow>(
      `SELECT kind, id, revision, public, body FROM content
       WHERE kind = 'article' AND id = ? AND public = 1`,
      id,
    );
  }

  insertIfAbsent(row: {
    kind: ContentKind;
    id: string;
    revision: number;
    visible: number;
    body: string;
  }): number {
    return this.db.run(
      `INSERT INTO content (kind, id, revision, public, body)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(kind, id) DO NOTHING`,
      row.kind,
      row.id,
      row.revision,
      row.visible,
      row.body,
    ).changes;
  }

  updateIfRevision(row: {
    kind: ContentKind;
    id: string;
    revision: number;
    visible: number;
    body: string;
  }): number {
    return this.db.run(
      `UPDATE content SET revision = ?, public = ?, body = ?
       WHERE kind = ? AND id = ? AND revision = ?`,
      row.revision + 1,
      row.visible,
      row.body,
      row.kind,
      row.id,
      row.revision,
    ).changes;
  }
}
