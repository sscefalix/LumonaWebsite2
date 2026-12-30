import { randomBytes } from "node:crypto";
import type { Database } from "../../core/db/database";
import { HttpError } from "../../core/http/errors";

export const FIRST_CARD_NUMBER = 10_000;
export const LAST_CARD_NUMBER = 99_999;
export const CARD_NUMBER_RANGE = LAST_CARD_NUMBER - FIRST_CARD_NUMBER + 1;

const BITS = 17;
const RIGHT_BITS = 8;
const RIGHT_MASK = (1 << RIGHT_BITS) - 1;
const ROUNDS = 8;
const MASK64 = (1n << 64n) - 1n;
const MIX_ADD = 0x9e3779b97f4a7c15n;
const MIX_MUL1 = 0xbf58476d1ce4e5b9n;
const MIX_MUL2 = 0x94d049bb133111ebn;

export function validCardNumber(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 5 &&
    /^[1-9][0-9]{4}$/.test(value)
  );
}

function mix(value: bigint, key: bigint, round: number, bits: number): bigint {
  let x = (value + key + BigInt(round + 1) * MIX_ADD) & MASK64;
  x = ((x ^ (x >> 30n)) * MIX_MUL1) & MASK64;
  x = ((x ^ (x >> 27n)) * MIX_MUL2) & MASK64;
  x ^= x >> 31n;
  return x & ((1n << BigInt(bits)) - 1n);
}

function permute17(value: number, key: bigint): number {
  let left = BigInt(value >> RIGHT_BITS);
  let right = BigInt(value & RIGHT_MASK);
  for (let round = 0; round < ROUNDS; round += 1) {
    const outputBits = round % 2 === 0 ? BITS - RIGHT_BITS : RIGHT_BITS;
    const nextLeft = right;
    const nextRight = left ^ mix(right, key, round, outputBits);
    left = nextLeft;
    right = nextRight;
  }
  return Number((left << BigInt(RIGHT_BITS)) | right);
}

function permuted(value: number, key: bigint): number {
  let result = permute17(value, key);
  while (result >= CARD_NUMBER_RANGE) result = permute17(result, key);
  return result;
}

/** Уникальный случайный номер карты для порядкового индекса выдачи. */
export function cardNumberForIndex(index: number, seed: bigint): string {
  return String(FIRST_CARD_NUMBER + permuted(index, seed));
}

type ClaimedIndex = { next_index: number; seed: string };

function claimNextIndex(db: Database): ClaimedIndex | undefined {
  return db.get<ClaimedIndex>(
    `INSERT INTO bank_number_state (id, next_index, seed)
     VALUES (1, 1, ?)
     ON CONFLICT(id) DO UPDATE
       SET next_index = bank_number_state.next_index + 1
       WHERE bank_number_state.next_index < ?
     RETURNING next_index, seed`,
    randomBytes(8).toString("hex"),
    CARD_NUMBER_RANGE,
  );
}

/** Атомарно занимает следующий индекс и возвращает свободный номер карты. */
export function allocateCardNumber(db: Database): string {
  for (;;) {
    const claimed = claimNextIndex(db);
    if (!claimed) {
      throw new HttpError(409, "Свободных номеров карт больше нет.");
    }
    const number = cardNumberForIndex(
      claimed.next_index - 1,
      BigInt(`0x${claimed.seed}`),
    );
    const occupied = db.get<{ number: string }>(
      "SELECT number FROM user_cards WHERE number = ? LIMIT 1",
      number,
    );
    if (!occupied) return number;
  }
}

function claimMigrationIndex(db: Database): ClaimedIndex {
  const claimed = db.get<ClaimedIndex>(
    `UPDATE bank_number_state
     SET next_index = next_index + 1
     WHERE id = 1 AND next_index < ?
     RETURNING next_index, seed`,
    CARD_NUMBER_RANGE,
  );
  if (!claimed) {
    throw new Error("Недостаточно пятизначных номеров для переноса карт.");
  }
  return claimed;
}

/** Перенумеровывает старые карты и обе стороны истории за одну транзакцию. */
export function migrateBankNumbers(db: Database): void {
  db.transaction(() => {
    db.run(
      `INSERT INTO bank_number_state (id, next_index, seed)
       VALUES (1, 0, ?)
       ON CONFLICT(id) DO NOTHING`,
      randomBytes(8).toString("hex"),
    );

    const cards = db.all<{ number: string }>(
      `SELECT number FROM user_cards
       ORDER BY created_at, user_id, kind`,
    );
    const numbers = cards.map((card) => card.number);
    const taken = new Set(numbers.filter((number) => validCardNumber(number)));
    const replacements = new Map<string, string>();

    for (const oldNumber of numbers) {
      if (validCardNumber(oldNumber)) continue;
      for (;;) {
        const claimed = claimMigrationIndex(db);
        const candidate = cardNumberForIndex(
          claimed.next_index - 1,
          BigInt(`0x${claimed.seed}`),
        );
        if (taken.has(candidate)) continue;
        taken.add(candidate);
        replacements.set(oldNumber, candidate);
        break;
      }
    }

    if (replacements.size === 0) return;

    for (const [oldNumber, newNumber] of replacements) {
      db.run(
        "UPDATE user_cards SET number = ? WHERE number = ?",
        newNumber,
        oldNumber,
      );
    }

    const operations = db.all<{
      id: string;
      from_party: string | null;
      to_party: string | null;
    }>("SELECT id, from_party, to_party FROM bank_operations");

    for (const operation of operations) {
      for (const column of ["from_party", "to_party"] as const) {
        const raw = operation[column];
        if (!raw) continue;
        try {
          const party = JSON.parse(raw) as { number?: unknown };
          if (typeof party.number !== "string") continue;
          const replacement = replacements.get(party.number);
          if (!replacement) continue;
          party.number = replacement;
          db.run(
            `UPDATE bank_operations SET ${column} = ? WHERE id = ?`,
            JSON.stringify(party),
            operation.id,
          );
        } catch {
          // Повреждённое JSON-поле истории не должно блокировать запуск.
        }
      }
    }
  });
}
