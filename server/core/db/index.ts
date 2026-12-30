import { getSettings } from "../../config";
import { singleton } from "../globals";
import { migrateBankNumbers } from "../../modules/bank/bank-numbers";
import { seedStarterArticles } from "../../modules/content/content.seed";
import { Database } from "./database";
import { SCHEMA_SQL } from "./schema";

function initializeDatabase(db: Database): Database {
  db.exec(SCHEMA_SQL);
  migrateBankNumbers(db);
  seedStarterArticles(db);
  return db;
}

export function createDatabase(path: string, initialize = true): Database {
  const db = new Database(path);
  return initialize ? initializeDatabase(db) : db;
}

/** Синглтон БД для текущих настроек; инициализируется при первом обращении. */
export function getDatabase(): Database {
  const settings = getSettings();
  return singleton(`database:${settings.databasePath}`, () =>
    createDatabase(settings.databasePath),
  );
}

export function getDatabaseForPath(path: string): Database {
  return singleton(`database:${path}`, () => createDatabase(path));
}

export function initializeSchema(db: Database): void {
  db.exec(SCHEMA_SQL);
}
