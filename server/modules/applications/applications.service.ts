import "server-only";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { getSettings } from "../../config";
import { getDatabase } from "../../core/db";
import type { Database } from "../../core/db/database";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import { isParseableTimestamp, parseIsoTimestamp } from "../../core/time";
import { isRecord } from "../../core/validation";

const APPLICATION_ID_PATTERN = /^[a-f0-9]{32}$/;

export type ApplicationStatus = "approved" | "rejected";
export type ApplicationReviewState = {
  status: ApplicationStatus | "pending";
  decidedAt: string | null;
  revision: number;
};
export type ApplicationRecord = {
  id: string;
  submittedAt: string;
  nickname: string;
  contact: string;
  about: string;
};
export type ApplicationListItem = ApplicationRecord & ApplicationReviewState;
export type ApplicationsList = {
  applications: ApplicationListItem[];
  unreadable: number;
};

type ApplicationReviewRow = {
  id: string;
  status: ApplicationStatus;
  decided_at: string;
  revision: number;
};

const PENDING_REVIEW: ApplicationReviewState = {
  status: "pending",
  decidedAt: null,
  revision: 0,
};

export function isApplicationId(value: unknown): value is string {
  return typeof value === "string" && APPLICATION_ID_PATTERN.test(value);
}

function readApplicationFile(
  directory: string,
  applicationId: string,
): ApplicationRecord | null {
  const path = join(directory, `${applicationId}.json`);
  let contents: string;
  try {
    contents = readFileSync(path, "utf8");
  } catch {
    return null;
  }
  let record: unknown;
  try {
    record = JSON.parse(contents);
  } catch {
    return null;
  }
  if (!isRecord(record)) return null;
  const submittedAt = record.submittedAt;
  if (
    record.id !== applicationId ||
    !isParseableTimestamp(submittedAt) ||
    typeof record.nickname !== "string" ||
    typeof record.contact !== "string" ||
    typeof record.about !== "string"
  ) {
    return null;
  }
  return {
    id: applicationId,
    submittedAt,
    nickname: record.nickname,
    contact: record.contact,
    about: record.about,
  };
}

/** Архив заявок из JSON-файлов и решения редакторов в SQLite. */
export class ApplicationsService {
  constructor(
    private readonly db: Database,
    private readonly directory: string,
  ) {}

  listApplications(): ApplicationsList {
    let entries: string[] = [];
    try {
      if (existsSync(this.directory)) {
        entries = readdirSync(this.directory).filter((name) =>
          name.endsWith(".json"),
        );
      }
    } catch {
      entries = [];
    }

    const reviews = new Map<string, ApplicationReviewState>();
    const rows = this.db.all<ApplicationReviewRow>(
      "SELECT id, status, decided_at, revision FROM application_reviews",
    );
    for (const row of rows) {
      reviews.set(row.id, {
        status: row.status,
        decidedAt: row.decided_at,
        revision: row.revision,
      });
    }

    const applications: ApplicationListItem[] = [];
    let unreadable = 0;
    for (const entry of entries) {
      const applicationId = entry.slice(0, -".json".length);
      if (!isApplicationId(applicationId)) continue;
      const record = readApplicationFile(this.directory, applicationId);
      if (!record) {
        unreadable += 1;
        continue;
      }
      applications.push({
        ...record,
        ...(reviews.get(applicationId) ?? PENDING_REVIEW),
      });
    }

    applications.sort((a, b) => {
      const delta =
        parseIsoTimestamp(b.submittedAt).getTime() -
        parseIsoTimestamp(a.submittedAt).getTime();
      if (delta !== 0 && Number.isFinite(delta)) return delta;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    return { applications, unreadable };
  }

  reviewApplication(
    applicationId: string,
    status: ApplicationStatus,
    revision: number,
  ): ApplicationReviewState {
    if (
      !isApplicationId(applicationId) ||
      !readApplicationFile(this.directory, applicationId)
    ) {
      throw new HttpError(404, "Application not found");
    }
    const decidedAt = new Date().toISOString();

    if (revision === 0) {
      const changes = this.db.run(
        `INSERT INTO application_reviews (id, status, decided_at, revision)
         VALUES (?, ?, ?, 1)
         ON CONFLICT(id) DO NOTHING`,
        applicationId,
        status,
        decidedAt,
      ).changes;
      if (changes === 1) {
        return { status, decidedAt, revision: 1 };
      }
    } else {
      const changes = this.db.run(
        `UPDATE application_reviews
         SET status = ?, decided_at = ?, revision = ?
         WHERE id = ? AND revision = ? AND status != ?`,
        status,
        decidedAt,
        revision + 1,
        applicationId,
        revision,
        status,
      ).changes;
      if (changes === 1) {
        return { status, decidedAt, revision: revision + 1 };
      }
    }

    const existing = this.db.get<ApplicationReviewRow>(
      "SELECT id, status, decided_at, revision FROM application_reviews WHERE id = ?",
      applicationId,
    );
    if (
      existing &&
      existing.status === status &&
      (existing.revision === revision || existing.revision === revision + 1)
    ) {
      return {
        status: existing.status,
        decidedAt: existing.decided_at,
        revision: existing.revision,
      };
    }
    throw new HttpError(409, "Application review changed");
  }
}

export function getApplicationsService(): ApplicationsService {
  return singleton(
    "service:applications",
    () => new ApplicationsService(getDatabase(), getSettings().applicationsDir),
  );
}
