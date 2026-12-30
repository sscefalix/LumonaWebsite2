import { Modal } from "../components/ui/Modal";
import { useState, useEffect, type FormEvent } from "react";
import { UserRound, X, CreditCard, Layers } from "lucide-react";
import { Select } from "../components/ui/Select";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import { apiErrorMessage, apiFetch, apiSend } from "../lib/api";
import { BANK_CARD_LABELS as labels } from "../lib/bank";
import { formatNumber } from "../lib/format";
import type { BankCard, BankRecipient, BankState } from "../lib/types";
import type { Flight } from "./BankExtras";
import { CardArt, CardModel } from "./CardArt";

export type TransferDraft = {
  mode: "internal" | "external";
  from: BankCard;
  number: string;
};

function CardField({
  label,
  card,
  cards,
  change,
}: {
  label: string;
  card?: BankCard;
  cards: BankCard[];
  change: (card: BankCard) => void;
}) {
  return (
    <Select
      label={label}
      value={card?.kind}
      onChange={(kind) => {
        const next = cards.find((c) => c.kind === kind);
        if (next) change(next);
      }}
      options={cards.map((c) => ({
        value: c.kind,
        label:
          labels[c.kind] +
          " № " +
          c.number +
          " · " +
          formatNumber(c.balance) +
          " АР",
        content: (
          <span className="payCardOption">
            <span className="walletMini">
              <CardArt kind={c.kind} />
            </span>
            <span>
              <strong>{labels[c.kind]}</strong>
              <small>№ {c.number}</small>
            </span>
            <b>
              {formatNumber(c.balance)} <span>АР</span>
            </b>
          </span>
        ),
      }))}
    />
  );
}
export function TransferDialog({
  draft,
  cards,
  close,
  complete,
}: {
  draft: TransferDraft;
  cards: BankCard[];
  close: () => void;
  complete: (next: BankState, flight: Flight) => void;
}) {
  const [mode, setMode] = useState(draft.mode);
  const internal = mode === "internal";
  const [from, setFrom] = useState(draft.from.kind);
  const [to, setTo] = useState(
    cards.find((c) => c.kind !== draft.from.kind)?.kind,
  );
  const source = cards.find((c) => c.kind === from);
  const targets = cards.filter((c) => c.kind !== from);
  const target = targets.find((c) => c.kind === to) ?? targets[0];
  const [number, setNumber] = useState(draft.number);
  const [raw, setRaw] = useState("");
  const [saving, save] = useState(false);
  const [error, fail] = useState("");
  const [lookup, resolve] = useState<BankRecipient | "failed" | null>(null);
  const [retry, refresh] = useState(0);
  const [hadNumber, markNumber] = useState(Boolean(draft.number));
  const [hadAmount, markAmount] = useState(false);
  function updateAmount(value: string) {
    if (value) markAmount(true);
    setRaw(value);
  }
  const validNumber = /^[1-9]\d{4}$/.test(number);
  const own = cards.some((c) => c.number === number);
  const check = !internal && validNumber && !own;

  useEffect(() => {
    if (!check) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await apiFetch<BankRecipient | null>(
          "/api/me/bank/lookup?number=" + number,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) resolve(result ?? "failed");
      } catch {
        if (!controller.signal.aborted) resolve("failed");
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [check, number, retry]);
  const recipient =
    lookup && lookup !== "failed" && lookup.status === "found" ? lookup : null;
  const numberError = !number
    ? hadNumber
      ? "Номер карты не может быть пустым."
      : ""
    : !validNumber
      ? "Укажи пять цифр без нуля в начале."
      : own || (lookup && lookup !== "failed" && lookup.status === "own")
        ? "Это твоя карта. Выбери «Между картами»."
        : lookup === "failed"
          ? "Не удалось проверить карту."
          : lookup?.status === "unknown"
            ? "Карта не найдена. Проверь номер."
            : "";
  const amount = Number(raw);
  const amountError = !raw
    ? hadAmount
      ? "Сумма не может быть пустой."
      : ""
    : !source
      ? "Карта списания недоступна."
      : source.balance === 0
        ? "На карте нет средств."
        : !/^\d+$/.test(raw) || !Number.isSafeInteger(amount) || amount < 1
          ? "Введи целое число от 1 АР."
          : amount > source.balance
            ? "Недостаточно средств. Доступно " +
              formatNumber(source.balance) +
              " АР."
            : "";
  const destination = internal ? target : recipient;
  const ready =
    source &&
    destination &&
    (internal || check) &&
    raw &&
    !amountError &&
    !saving;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || !source || !destination) return;
    save(true);
    fail("");
    try {
      const next = await apiSend<BankState>(
        internal ? "/api/me/bank/transfer" : "/api/me/bank/transfer-external",
        "POST",
        {
          fromId: source.kind,
          amount,
          ...(internal ? { toId: destination.kind } : { number }),
        },
      );
      complete(next, {
        from: source.kind,
        to: destination.kind,
        amount,
        recipient: internal
          ? labels[destination.kind] + " · № " + target?.number
          : "@" + recipient?.nickname,
      });
    } catch (e) {
      fail(apiErrorMessage(e));
      save(false);
    }
  }
  return (
    <Modal variant="transfer" label="Перевод" locked={saving} onClose={close}>
      <div className="walletCrest">
        <CardModel kind={from} />
      </div>
      <form className="walletScroll" onSubmit={submit} noValidate>
        <fieldset disabled={saving} onChange={() => fail("")}>
          <div className="accountRow">
            <h2>Перевод</h2>
            <button type="button" aria-label="Закрыть" onClick={close}>
              <X />
            </button>
          </div>
          <div
            role="group"
            aria-label="Тип перевода"
            className="payModes"
            data-internal={internal}
          >
            {(["external", "internal"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                disabled={m === "internal" && cards.length < 2}
                onClick={() => {
                  if (mode !== m) {
                    setMode(m);
                    resolve(null);
                    fail("");
                  }
                }}
              >
                {m === "internal" ? (
                  <>
                    <Layers size={18} aria-hidden />
                    Между картами
                  </>
                ) : (
                  <>
                    <UserRound size={18} aria-hidden />
                    Игроку
                  </>
                )}
              </button>
            ))}
          </div>
          {cards.length < 2 && (
            <small>Для перевода между картами выпусти вторую карту.</small>
          )}
          <CardField
            label="С карты"
            card={source}
            cards={cards}
            change={(c) => {
              if (c.kind === target?.kind) setTo(from);
              setFrom(c.kind);
              fail("");
            }}
          />
          <div className="payDestination" key={mode}>
            {internal ? (
              <CardField
                label="На карту"
                card={target}
                cards={targets}
                change={(c) => {
                  setTo(c.kind);
                  fail("");
                }}
              />
            ) : (
              <>
                <label>
                  Номер карты игрока
                  <span className="payField">
                    <CreditCard size={21} aria-hidden />
                    <input
                      name="number"
                      autoComplete="off"
                      inputMode="numeric"
                      placeholder="5 цифр"
                      value={number}
                      aria-invalid={!!numberError}
                      aria-describedby="recipientHint"

                      onChange={(e) => {
                        if (number === e.target.value.trim()) return;
                        if (e.target.value.trim()) markNumber(true);
                        setNumber(e.target.value.trim());
                        resolve(null);
                      }}
                    />
                  </span>
                </label>
                <div
                  id="recipientHint"
                  aria-live="polite"
                  className="payHint"
                  data-invalid={!!numberError}
                >
                  {numberError ||
                    (check && !lookup ? (
                      <Skeleton width="70%" height={14} />
                    ) : recipient ? (
                      "@" + recipient.nickname + " · " + labels[recipient.kind]
                    ) : (
                      ""
                    ))}
                  {lookup === "failed" && (
                    <button
                      type="button"
                      onClick={() => {
                        resolve(null);
                        refresh((n) => n + 1);
                      }}
                    >
                      Повторить
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
          <label>
            Сумма
            <span className="payField">
              <span className="payGem" aria-hidden>
                <CardModel kind="diamond" />
              </span>
              <input
                name="amount"
                inputMode="numeric"
                placeholder="0"
                autoComplete="off"
                value={raw}
                onChange={(e) => updateAmount(e.target.value.trim())}
                aria-invalid={!!amountError}
                aria-describedby="amountHint"
              />
              <b>АР</b>
            </span>
          </label>
          <div
            id="amountHint"
            className="payHint"
            data-invalid={!!amountError}
            aria-live="polite"
          >
            {amountError}
          </div>
          {source && source.balance > 0 && (
            <div className="walletQuick">
              {[25, 50, 100].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    fail("");
                    updateAmount(
                      String(
                        Math.max(1, Math.floor((source.balance * n) / 100)),
                      ),
                    );
                  }}
                >
                  {n === 100 ? "Всё" : n + "%"}
                </button>
              ))}
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={!ready} loading={saving}>
            {ready ? "Перевести " + formatNumber(amount) + " АР" : "Перевести"}
          </Button>
        </fieldset>
      </form>
    </Modal>
  );
}
