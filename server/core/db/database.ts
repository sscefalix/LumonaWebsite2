import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type DbValue = string | number | null;
export type RunResult = { changes: number; lastInsertRowid: number };

/** Обёртка над встроенным SQLite Node.js с явными транзакциями. */
export class Database {
  private readonly connection: DatabaseSync;

  constructor(path: string) {
    if (path !== ":memory:") {
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    }
    this.connection = new DatabaseSync(path);
    this.connection.exec(
      "PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2500;",
    );
  }

  exec(sql: string): void {
    this.connection.exec(sql);
  }

  run(sql: string, ...params: DbValue[]): RunResult {
    const result = this.connection.prepare(sql).run(...params);
    return {
      changes: Number(result.changes),
      lastInsertRowid: Number(result.lastInsertRowid),
    };
  }

  get<T>(sql: string, ...params: DbValue[]): T | undefined {
    const row = this.connection.prepare(sql).get(...params);
    return row === undefined ? undefined : (row as T);
  }

  all<T>(sql: string, ...params: DbValue[]): T[] {
    return this.connection.prepare(sql).all(...params) as T[];
  }

  transaction<T>(action: () => T): T {
    this.exec("BEGIN IMMEDIATE");
    try {
      const result = action();
      this.exec("COMMIT");
      return result;
    } catch (error) {
      try {
        this.exec("ROLLBACK");
      } catch {
        // Транзакция могла быть уже отменена SQLite.
      }
      throw error;
    }
  }

  close(): void {
    this.connection.close();
  }
}

export function parseJsonColumn<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
