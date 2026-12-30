import type { Database } from "../../core/db/database";
import { STARTER_ARTICLES } from "./content.constants";
import { entryBody } from "./content.types";

const LEGACY_INSTRUCTION = "Как подать заявку и что произойдёт после отправки.";

/** Создаёт стартовые статьи вики, сохраняя правки редакторов. */
export function seedStarterArticles(db: Database): void {
  for (const article of STARTER_ARTICLES) {
    const body = entryBody(article);
    if (article.id === "kak-vstupit") {
      db.run(
        `INSERT INTO content (kind, id, revision, public, body)
         VALUES ('article', ?, ?, ?, ?)
         ON CONFLICT(kind, id) DO UPDATE SET
           body = excluded.body,
           revision = excluded.revision
         WHERE content.revision = 1 AND instr(content.body, ?) > 0`,
        article.id,
        article.revision,
        article.published ? 1 : 0,
        body,
        LEGACY_INSTRUCTION,
      );
    } else {
      db.run(
        `INSERT INTO content (kind, id, revision, public, body)
         VALUES ('article', ?, ?, ?, ?)
         ON CONFLICT(kind, id) DO NOTHING`,
        article.id,
        article.revision,
        article.published ? 1 : 0,
        body,
      );
    }
  }
}
