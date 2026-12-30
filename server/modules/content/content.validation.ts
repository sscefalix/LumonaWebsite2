import { HttpError } from "../../core/http/errors";
import { isRecord } from "../../core/validation";
import { STAFF_ROLE_KEYS, type StaffRoleKey } from "./content.constants";
import type { ArticleSection, EntryDraft } from "./content.types";

const ENTRY_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function invalid(message: string): never {
  throw new HttpError(400, message);
}

function trimmedField(value: unknown, min: number, max: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < min || text.length > max) {
    invalid("Invalid content field length");
  }
  return text;
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Проверка черновика вики/состава (порт validation.read_entry_draft). */
export function readEntryDraft(payload: unknown): {
  kind: "article" | "member";
  entry: EntryDraft;
} {
  if (!isRecord(payload) || !isRecord(payload.entry)) {
    invalid("Invalid content payload");
  }
  const entry = payload.entry;

  const entryId = entry.id;
  const revision = entry.revision;
  const published = entry.published;
  if (
    typeof entryId !== "string" ||
    entryId.length > 80 ||
    !ENTRY_ID_PATTERN.test(entryId) ||
    !isNonNegativeInt(revision) ||
    typeof published !== "boolean"
  ) {
    invalid("Invalid content identifier or revision");
  }

  if (payload.kind === "article") {
    const sections = entry.sections;
    if (
      !Array.isArray(sections) ||
      sections.length < 1 ||
      sections.length > 8
    ) {
      invalid("Invalid article sections");
    }
    const parsedSections: ArticleSection[] = [];
    for (const section of sections) {
      if (!isRecord(section)) invalid("Invalid content payload");
      parsedSections.push({
        heading: trimmedField(section.heading, 0, 100),
        text: trimmedField(section.text, 1, 2000),
      });
    }
    return {
      kind: "article",
      entry: {
        id: entryId,
        revision,
        published,
        title: trimmedField(entry.title, 2, 100),
        category: trimmedField(entry.category, 2, 45),
        summary: trimmedField(entry.summary, 2, 260),
        sections: parsedSections,
      },
    };
  }

  const role = entry.role;
  if (
    payload.kind !== "member" ||
    typeof role !== "string" ||
    !STAFF_ROLE_KEYS.has(role)
  ) {
    invalid("Invalid content kind or staff role");
  }

  return {
    kind: "member",
    entry: {
      id: entryId,
      revision,
      published,
      role: role as StaffRoleKey,
      name: trimmedField(entry.name, 2, 48),
      position: trimmedField(entry.position, 0, 65),
      description: trimmedField(entry.description, 0, 280),
    },
  };
}
