import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase } from "../../core/db";
import type { Database } from "../../core/db/database";
import { singleton } from "../../core/globals";
import { HttpError } from "../../core/http/errors";
import type { UserRow } from "../auth/auth.types";
import { allocateCardNumber, validCardNumber } from "./bank-numbers";

export const BANK_CARD_KINDS = new Set([
  "diamond",
  "emerald",
  "gold",
  "netherite",
  "creeper",
  "snow",
  "amethyst",
  "redstone",
  "lapis",
  "copper",
  "quartz",
  "echo",
]);
export const SPONSOR_KINDS = new Set([
  "diamond",
  "netherite",
  "amethyst",
  "echo",
]);
export const CARD_LIMIT = 4;

export type CardRow = {
  user_id: string;
  kind: string;
  number: string;
  balance: number;
  created_at: string;
  is_main: number;
};

type OperationRow = {
  id: string;
  user_id: string;
  at: string;
  from_kind: string;
  to_kind: string;
  amount: number;
  from_party: string | null;
  to_party: string | null;
};

export type BankPartyDto = { number: string; nickname: string };
export type BankCardDto = {
  id: string;
  kind: string;
  number: string;
  balance: number;
  createdAt: string;
  isMain: boolean;
};
export type BankOperationDto = {
  id: string;
  at: string;
  fromId: string;
  toId: string;
  amount: number;
  from?: BankPartyDto;
  to?: BankPartyDto;
};
export type BankState = {
  cards: BankCardDto[];
  operations: BankOperationDto[];
};
export type BankRecipient =
  | { status: "own" }
  | { status: "unknown" }
  | { status: "found"; nickname: string; kind: string };

function cardDto(card: CardRow): BankCardDto {
  return {
    id: card.kind,
    kind: card.kind,
    number: card.number,
    balance: card.balance,
    createdAt: card.created_at,
    isMain: card.is_main === 1,
  };
}

function parseParty(raw: string | null): { number: string } | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as { number?: unknown }).number === "string"
    ) {
      return { number: (parsed as { number: string }).number };
    }
  } catch {
    // Повреждённая запись истории не ломает весь ответ.
  }
  return null;
}

/** Банк игрока: карты, переводы, история и генерация номеров. */
export class BankService {
  constructor(private readonly db: Database) {}

  private cardPlayers(numbers: Iterable<string>): Map<string, string> {
    const unique = Array.from(new Set(numbers));
    if (unique.length === 0) return new Map();
    const placeholders = unique.map(() => "?").join(", ");
    const rows = this.db.all<{ number: string; player: string }>(
      `SELECT uc.number AS number, ml.player AS player
       FROM user_cards uc
       JOIN users u ON u.id = uc.user_id
       JOIN minecraft_links ml ON ml.discord_id = u.discord_id
       WHERE uc.number IN (${placeholders})`,
      ...unique,
    );
    const map = new Map<string, string>();
    for (const row of rows) {
      if (row.player) map.set(row.number, row.player);
    }
    return map;
  }

  private userCards(userId: string): CardRow[] {
    return this.db.all<CardRow>(
      `SELECT user_id, kind, number, balance, created_at, is_main
       FROM user_cards WHERE user_id = ?`,
      userId,
    );
  }

  bankState(userId: string): BankState {
    const cards = this.db.all<CardRow>(
      `SELECT user_id, kind, number, balance, created_at, is_main
       FROM user_cards WHERE user_id = ?
       ORDER BY created_at, kind`,
      userId,
    );
    const operations = this.db.all<OperationRow>(
      `SELECT id, user_id, at, from_kind, to_kind, amount, from_party, to_party
       FROM bank_operations WHERE user_id = ?
       ORDER BY at DESC, id DESC LIMIT 12`,
      userId,
    );

    const parsed = operations.map((operation) => ({
      operation,
      from: parseParty(operation.from_party),
      to: parseParty(operation.to_party),
    }));
    const players = this.cardPlayers(
      parsed.flatMap(({ from, to }) => [
        ...(from ? [from.number] : []),
        ...(to ? [to.number] : []),
      ]),
    );

    return {
      cards: cards.map(cardDto),
      operations: parsed.map(({ operation, from, to }) => {
        const dto: BankOperationDto = {
          id: operation.id,
          at: operation.at,
          fromId: operation.from_kind,
          toId: operation.to_kind,
          amount: operation.amount,
        };
        if (from) {
          dto.from = {
            number: from.number,
            nickname: players.get(from.number) ?? "Игрок",
          };
        }
        if (to) {
          dto.to = {
            number: to.number,
            nickname: players.get(to.number) ?? "Игрок",
          };
        }
        return dto;
      }),
    };
  }

  private sponsorActive(user: UserRow): boolean {
    if (user.is_sponsor === 1) return true;
    const subscription = this.db.get<{ expires_at: number }>(
      "SELECT expires_at FROM sponsor_subscriptions WHERE user_id = ?",
      user.id,
    );
    return Boolean(subscription && subscription.expires_at > Date.now() / 1000);
  }

  private validAmount(amount: unknown): number {
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1) {
      throw new HttpError(400, "Сумма перевода — целое число АР от 1.");
    }
    return amount;
  }

  private addOperation(params: {
    userId: string;
    fromKind: string;
    toKind: string;
    amount: number;
    fromParty?: { number: string };
    toParty?: { number: string };
  }): void {
    this.db.run(
      `INSERT INTO bank_operations
        (id, user_id, at, from_kind, to_kind, amount, from_party, to_party)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      randomUUID().replace(/-/g, ""),
      params.userId,
      new Date().toISOString(),
      params.fromKind,
      params.toKind,
      params.amount,
      params.fromParty ? JSON.stringify(params.fromParty) : null,
      params.toParty ? JSON.stringify(params.toParty) : null,
    );
  }

  issueCard(user: UserRow, kind: unknown): BankState {
    if (typeof kind !== "string" || !BANK_CARD_KINDS.has(kind)) {
      throw new HttpError(400, "Такого дизайна нет.");
    }

    this.db.transaction(() => {
      const number = allocateCardNumber(this.db);
      const cards = this.userCards(user.id);
      if (cards.some((card) => card.kind === kind)) {
        throw new HttpError(400, "Карта такого дизайна у тебя уже есть.");
      }
      if (cards.length >= CARD_LIMIT) {
        throw new HttpError(400, "Лимит карт — 4 на одного игрока.");
      }
      if (SPONSOR_KINDS.has(kind) && !this.sponsorActive(user)) {
        throw new HttpError(403, "Этот дизайн доступен только спонсорам.");
      }
      this.db.run(
        `INSERT INTO user_cards
          (user_id, kind, number, balance, created_at, is_main)
         VALUES (?, ?, ?, 0, ?, ?)`,
        user.id,
        kind,
        number,
        new Date().toISOString(),
        cards.length === 0 ? 1 : 0,
      );
    });
    return this.bankState(user.id);
  }

  setMainCard(user: UserRow, cardId: unknown): BankState {
    if (typeof cardId !== "string") {
      throw new HttpError(400, "Выбери карту.");
    }
    const cards = this.userCards(user.id);
    if (!cards.some((card) => card.kind === cardId)) {
      throw new HttpError(400, "Выбери карту.");
    }
    this.db.run(
      `UPDATE user_cards
       SET is_main = CASE WHEN kind = ? THEN 1 ELSE 0 END
       WHERE user_id = ?`,
      cardId,
      user.id,
    );
    return this.bankState(user.id);
  }

  transfer(
    user: UserRow,
    fromId: unknown,
    toId: unknown,
    amount: unknown,
  ): BankState {
    const validatedAmount = this.validAmount(amount);
    this.db.transaction(() => {
      const cards = this.userCards(user.id);
      const source = cards.find(
        (card) => typeof fromId === "string" && card.kind === fromId,
      );
      const target = cards.find(
        (card) => typeof toId === "string" && card.kind === toId,
      );
      if (!source || !target) {
        throw new HttpError(400, "Выбери две карты для перевода.");
      }
      if (source.kind === target.kind) {
        throw new HttpError(400, "Перевод проходит между разными картами.");
      }
      if (validatedAmount > source.balance) {
        throw new HttpError(400, "На этой карте недостаточно АР.");
      }

      this.db.run(
        "UPDATE user_cards SET balance = balance - ? WHERE user_id = ? AND kind = ?",
        validatedAmount,
        user.id,
        source.kind,
      );
      this.db.run(
        "UPDATE user_cards SET balance = balance + ? WHERE user_id = ? AND kind = ?",
        validatedAmount,
        user.id,
        target.kind,
      );
      this.addOperation({
        userId: user.id,
        fromKind: source.kind,
        toKind: target.kind,
        amount: validatedAmount,
      });
    });
    return this.bankState(user.id);
  }

  lookupCard(user: UserRow, rawNumber: unknown): BankRecipient | null {
    if (!validCardNumber(rawNumber)) return null;
    const number = rawNumber;
    const cards = this.userCards(user.id);
    if (cards.some((card) => card.number === number)) {
      return { status: "own" };
    }
    const target = this.db.get<CardRow>(
      `SELECT user_id, kind, number, balance, created_at, is_main
       FROM user_cards WHERE number = ?`,
      number,
    );
    if (!target) return { status: "unknown" };
    const nickname = this.cardPlayers([number]).get(number) ?? "Игрок";
    return { status: "found", nickname, kind: target.kind };
  }

  transferExternal(
    user: UserRow,
    fromId: unknown,
    rawNumber: unknown,
    amount: unknown,
  ): BankState {
    const validatedAmount = this.validAmount(amount);
    this.db.transaction(() => {
      const cards = this.userCards(user.id);
      const source = cards.find(
        (card) => typeof fromId === "string" && card.kind === fromId,
      );
      if (!source) {
        throw new HttpError(400, "Выбери карту списания.");
      }
      if (validatedAmount > source.balance) {
        throw new HttpError(400, "На этой карте недостаточно АР.");
      }
      if (!validCardNumber(rawNumber)) {
        throw new HttpError(
          400,
          "Введи пятизначный номер карты от 10000 до 99999.",
        );
      }
      if (cards.some((card) => card.number === rawNumber)) {
        throw new HttpError(
          400,
          "Это твоя карта — переводи между своими во вкладке «Между картами».",
        );
      }
      const target = this.db.get<CardRow>(
        `SELECT user_id, kind, number, balance, created_at, is_main
         FROM user_cards WHERE number = ?`,
        rawNumber,
      );
      if (!target) {
        throw new HttpError(
          400,
          "Карта с таким номером не найдена. Проверь номер и попробуй снова.",
        );
      }

      const owner = this.db.get<{ id: string }>(
        "SELECT id FROM users WHERE id = ?",
        target.user_id,
      );

      this.db.run(
        "UPDATE user_cards SET balance = balance - ? WHERE user_id = ? AND kind = ?",
        validatedAmount,
        user.id,
        source.kind,
      );
      this.db.run(
        "UPDATE user_cards SET balance = balance + ? WHERE user_id = ? AND kind = ?",
        validatedAmount,
        target.user_id,
        target.kind,
      );
      this.addOperation({
        userId: user.id,
        fromKind: source.kind,
        toKind: target.kind,
        amount: validatedAmount,
        toParty: { number: rawNumber },
      });
      if (owner) {
        this.addOperation({
          userId: owner.id,
          fromKind: source.kind,
          toKind: target.kind,
          amount: validatedAmount,
          fromParty: { number: source.number },
        });
      }
    });
    return this.bankState(user.id);
  }
}

export function getBankService(): BankService {
  return singleton("service:bank", () => new BankService(getDatabase()));
}
