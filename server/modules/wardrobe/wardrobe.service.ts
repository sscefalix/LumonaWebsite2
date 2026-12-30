import "server-only";
import { getDatabase } from "../../core/db";
import type { Database } from "../../core/db/database";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import { isRecord } from "../../core/validation";
import type { UserRow } from "../auth/auth.types";
import catalogData from "./catalog.json";

export type WardrobeItem = {
  id: string;
  slot: "hat" | "pet" | "accessory" | "wings" | "trail";
  name: string;
  description: string;
  rarity: string;
};

export type Outfit = Record<string, string>;

export type WardrobePreset = { name: string; outfit: Outfit };
export type WardrobeHistoryEntry = { at: string; outfit: Outfit };

export type WardrobeSnapshot = {
  items: WardrobeItem[];
  revision: number;
  owned: string[];
  equipped: Outfit;
  favorites: string[];
  presets: WardrobePreset[];
  history: WardrobeHistoryEntry[];
};

export type WardrobeChange = {
  revision: number;
  action: "favorite" | "equip" | "preset" | "delete";
  item: string;
  outfit: Outfit;
  name: string;
};

const CATALOG = catalogData as WardrobeItem[];
const SLOTS = new Map(CATALOG.map((item) => [item.id, item.slot]));
const FREE = new Set(["santa_hat", "bunny_ears"]);
const MAX_HISTORY = 30;
const MAX_PRESETS = 12;
const CHANGE_KEYS = new Set(["revision", "action", "item", "outfit", "name"]);
const ACTIONS = new Set(["favorite", "equip", "preset", "delete"]);

type WardrobeRow = {
  user_id: string;
  player: string;
  revision: number;
  owned: string;
  equipped: string;
  favorites: string;
  presets: string;
  history: string;
};

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function sortedUnique(values: Iterable<string>): string[] {
  return Array.from(new Set(values)).sort();
}

/** Гардероб: косметика, образы, избранное и наборы с оптимистичной ревизией. */
export class WardrobeService {
  constructor(private readonly db: Database) {}

  private state(user: UserRow): { row: WardrobeRow; player: string } {
    const link = this.db.get<{ player: string }>(
      "SELECT player FROM minecraft_links WHERE discord_id = ?",
      user.discord_id,
    );
    if (!link) throw new HttpError(403, "Сначала привяжи Minecraft");
    const player = link.player.toLowerCase();
    this.db.run(
      `INSERT INTO wardrobes (user_id, player, revision, owned, equipped, favorites, presets, history)
       VALUES (?, ?, 0, '[]', '{}', '[]', '[]', '[]')
       ON CONFLICT(user_id, player) DO NOTHING`,
      user.id,
      player,
    );
    const row = this.db.get<WardrobeRow>(
      `SELECT user_id, player, revision, owned, equipped, favorites, presets, history
       FROM wardrobes WHERE user_id = ? AND player = ?`,
      user.id,
      player,
    );
    if (!row) throw new Error("Wardrobe row was not created");
    return { row, player };
  }

  private ownedFromRow(row: WardrobeRow): string[] {
    const stored = parseJson<unknown>(row.owned, []);
    const list = Array.isArray(stored)
      ? stored.filter((item): item is string => typeof item === "string")
      : [];
    return sortedUnique([...FREE, ...list].filter((item) => SLOTS.has(item)));
  }

  private snapshot(row: WardrobeRow): WardrobeSnapshot {
    const owned = this.ownedFromRow(row);
    const ownedSet = new Set(owned);
    const rawEquipped = parseJson<unknown>(row.equipped, {});
    const equipped: Outfit = {};
    if (isRecord(rawEquipped)) {
      for (const [slot, item] of Object.entries(rawEquipped)) {
        if (
          typeof item === "string" &&
          ownedSet.has(item) &&
          SLOTS.get(item) === slot
        ) {
          equipped[slot] = item;
        }
      }
    }
    const favorites = parseJson<unknown>(row.favorites, []);
    const presets = parseJson<unknown>(row.presets, []);
    const history = parseJson<unknown>(row.history, []);
    return {
      items: CATALOG,
      revision: row.revision,
      owned,
      equipped,
      favorites: Array.isArray(favorites)
        ? favorites.filter((item): item is string => typeof item === "string")
        : [],
      presets: Array.isArray(presets) ? (presets as WardrobePreset[]) : [],
      history: Array.isArray(history)
        ? (history as WardrobeHistoryEntry[])
        : [],
    };
  }

  read(user: UserRow): WardrobeSnapshot {
    const { row } = this.state(user);
    return this.snapshot(row);
  }

  write(user: UserRow, change: WardrobeChange): WardrobeSnapshot {
    const { row, player } = this.state(user);
    if (row.revision !== change.revision) {
      throw new HttpError(409, "Гардероб изменился. Повтори действие.");
    }

    const outfit = change.outfit;
    for (const [slot, item] of Object.entries(outfit)) {
      if (SLOTS.get(item) !== slot) {
        throw new HttpError(422, "Предмет не подходит для этого слота");
      }
    }

    let column: "favorites" | "equipped" | "history" | "presets";
    let value: string;
    let extraColumn: "history" | null = null;
    let extraValue: string | null = null;

    if (change.action === "favorite") {
      if (!SLOTS.has(change.item)) {
        throw new HttpError(422, "Предмет не найден");
      }
      const favorites = this.snapshot(row).favorites;
      const next = new Set(favorites);
      if (next.has(change.item)) next.delete(change.item);
      else next.add(change.item);
      column = "favorites";
      value = JSON.stringify(Array.from(next).sort());
    } else if (change.action === "equip") {
      const stored = parseJson<unknown>(row.owned, []);
      const owned = new Set<string>([
        ...FREE,
        ...(Array.isArray(stored)
          ? stored.filter((item): item is string => typeof item === "string")
          : []),
      ]);
      if (!Object.values(outfit).every((item) => owned.has(item))) {
        throw new HttpError(403, "В образе есть недоступные предметы");
      }
      const previousHistory = this.snapshot(row).history;
      const event: WardrobeHistoryEntry = {
        at: new Date().toISOString(),
        outfit,
      };
      column = "equipped";
      value = JSON.stringify(outfit);
      extraColumn = "history";
      extraValue = JSON.stringify([
        event,
        ...previousHistory.slice(0, MAX_HISTORY - 1),
      ]);
    } else {
      const name = change.name.trim();
      const presets = this.snapshot(row).presets.filter(
        (preset) =>
          preset &&
          typeof preset.name === "string" &&
          preset.name.toLowerCase() !== name.toLowerCase(),
      );
      if (
        !name ||
        (change.action === "preset" &&
          (Object.keys(outfit).length === 0 || presets.length >= MAX_PRESETS))
      ) {
        throw new HttpError(
          422,
          "Укажи название и выбери предметы. Максимум 12 наборов.",
        );
      }
      if (change.action === "preset") {
        presets.unshift({ name, outfit });
      }
      column = "presets";
      value = JSON.stringify(presets);
    }

    const sets = [`${column} = ?`];
    const params: (string | number)[] = [value];
    if (extraColumn && extraValue !== null) {
      sets.push(`${extraColumn} = ?`);
      params.push(extraValue);
    }
    params.push(change.revision + 1, row.user_id, row.player, change.revision);
    const updated = this.db.run(
      `UPDATE wardrobes SET ${sets.join(", ")}, revision = ?
       WHERE user_id = ? AND player = ? AND revision = ?`,
      ...params,
    ).changes;
    if (updated !== 1) {
      throw new HttpError(409, "Гардероб изменился. Повтори действие.");
    }
    const fresh = this.db.get<WardrobeRow>(
      `SELECT user_id, player, revision, owned, equipped, favorites, presets, history
       FROM wardrobes WHERE user_id = ? AND player = ?`,
      user.id,
      player,
    ) as WardrobeRow;
    return this.snapshot(fresh);
  }
}

export function parseWardrobeChange(payload: unknown): WardrobeChange {
  const invalid = (): never => {
    throw new HttpError(422, "Invalid wardrobe request");
  };
  if (!isRecord(payload)) return invalid();
  if (!Object.keys(payload).every((key) => CHANGE_KEYS.has(key))) {
    return invalid();
  }
  const revision = payload.revision;
  if (
    typeof revision !== "number" ||
    !Number.isInteger(revision) ||
    revision < 0
  ) {
    return invalid();
  }
  const action = payload.action;
  if (typeof action !== "string" || !ACTIONS.has(action)) return invalid();

  const item = payload.item ?? "";
  if (typeof item !== "string" || item.length > 80) return invalid();

  const outfitRaw = payload.outfit ?? {};
  if (!isRecord(outfitRaw)) return invalid();
  const outfitEntries = Object.entries(outfitRaw);
  if (outfitEntries.length > 5) return invalid();
  const outfit: Outfit = {};
  for (const [slot, value] of outfitEntries) {
    if (typeof value !== "string") return invalid();
    outfit[slot] = value;
  }

  const name = payload.name ?? "";
  if (typeof name !== "string" || name.length > 32) return invalid();

  return {
    revision,
    action: action as WardrobeChange["action"],
    item,
    outfit,
    name,
  };
}

export function getWardrobeService(): WardrobeService {
  return singleton(
    "service:wardrobe",
    () => new WardrobeService(getDatabase()),
  );
}
