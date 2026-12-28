"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRightLeft, Check, Copy, Diamond, Send, X } from "lucide-react";
import { Button } from "../components/ui/Button";
import { copyText } from "../utils/clipboard";
import { CardTilt } from "./DepthCard";
import { Winter } from "./Art";

const CARDS = ["Снежная", "Незеритовая", "Кварцевая", "Золотая"] as const;
const CARD_NUMBERS = ["45016", "97791", "79695", "36023"] as const;
const OPERATION_TYPES = ["Все операции", "Между картами", "Игрокам"] as const;
const INITIAL_FUNDS: readonly number[] = [0, 195, 0, 720];
const COPY_FEEDBACK_MS = 1600;

type TransferMode = 1 | 2;
type Operation = {
  type: TransferMode;
  detail: string;
  amount: number;
};

const INITIAL_HISTORY: readonly Operation[] = [
  {
    type: 1,
    detail: "Снежная → Незеритовая · 13 дек., 13:15",
    amount: 45,
  },
];

function formatTransferTime(date = new Date()): string {
  return date.toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" });
}

type BankProps = {
  name: string;
  onBalance: (balance: number) => void;
};

export function Bank({ name, onBalance }: BankProps) {
  const [activeCard, setActiveCard] = useState(0);
  const [funds, setFunds] = useState<number[]>(() => [...INITIAL_FUNDS]);
  const [history, setHistory] = useState<Operation[]>(() => [
    ...INITIAL_HISTORY,
  ]);
  const [filter, setFilter] = useState(0);
  const [mode, setMode] = useState<TransferMode>(1);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const total = funds.reduce((sum, value) => sum + value, 0);
  const rows = history.filter((row) => !filter || row.type === filter);
  const activeFunds = funds[activeCard];
  const activeNumber = CARD_NUMBERS[activeCard];

  function selectCard(index: number) {
    setActiveCard(index);
    setCopied(false);
  }

  function openDialog(nextMode: TransferMode) {
    setMode(nextMode);
    dialogRef.current?.showModal();
  }

  async function copyCardNumber() {
    const succeeded = await copyText(activeNumber);
    if (!succeeded) {
      window.prompt("Номер карты", activeNumber);
      return;
    }
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(
      () => setCopied(false),
      COPY_FEEDBACK_MS,
    );
  }

  function handleTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = Number(data.get("amount"));
    const target = String(data.get("target") ?? "").trim();
    const balance = funds[activeCard];
    const isCardTransfer = mode === 1;
    const targetCardIndex = isCardTransfer ? Number(target) : -1;
    const validTarget = isCardTransfer
      ? Number.isInteger(targetCardIndex) &&
        targetCardIndex >= 0 &&
        targetCardIndex < CARDS.length &&
        targetCardIndex !== activeCard
      : target.length > 0;

    if (
      !validTarget ||
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      amount > balance
    ) {
      return;
    }

    const nextFunds = [...funds];
    nextFunds[activeCard] -= amount;
    if (isCardTransfer) nextFunds[targetCardIndex] += amount;
    setFunds(nextFunds);

    onBalance(isCardTransfer ? total : total - amount);
    setFilter(0);
    setHistory((previous) => [
      {
        type: mode,
        detail: `${CARDS[activeCard]} → ${
          isCardTransfer ? CARDS[targetCardIndex] : target
        } · ${formatTransferTime()}`,
        amount,
      },
      ...previous,
    ]);
    dialogRef.current?.close();
  }

  return (
    <div className="tabPane">
      <div className="accountRow">
        <h1>Банк</h1>
        <small>
          <Diamond size={17} />
          Алмазная руда · АР
        </small>
      </div>
      <div className="bankHero">
        <div>
          <small>Общий баланс</small>
          <strong>
            {total} <em>АР</em>
          </strong>
          <small>
            {CARDS[activeCard]} · № {activeNumber} · {activeFunds} АР
          </small>
          <div className="bankActions">
            <Button
              size="sm"
              onClick={() => openDialog(2)}
              startIcon={<Send size={16} />}
            >
              Перевести
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openDialog(1)}
              startIcon={<ArrowRightLeft size={16} />}
            >
              Между картами
            </Button>
          </div>
        </div>
        <CardTilt
          className={`bankPlastic plastic${activeCard}`}
          key={activeCard}
        >
          <Winter />
          <b>♦ Lumona　{CARDS[activeCard]}</b>
          <i />
          <button
            type="button"
            aria-label="Скопировать номер карты"
            onClick={copyCardNumber}
          >
            № {activeNumber} {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
          <div className="accountRow">
            {name}
            {activeCard === 0 && <b>♥ Основная</b>}
          </div>
        </CardTilt>
      </div>
      <div className="bankGrid">
        <section>
          <div className="accountRow">
            <h2>Мои карты</h2>
            <small>4 из 4</small>
          </div>
          {CARDS.map((card, index) => (
            <button
              type="button"
              key={card}
              className="bankChoice"
              aria-pressed={index === activeCard}
              onClick={() => selectCard(index)}
            >
              <i className={`plastic${index}`} />
              <div>
                {card}
                <small>№ {CARD_NUMBERS[index]}</small>
              </div>
              <b>{funds[index]} АР</b>
            </button>
          ))}
        </section>
        <section>
          <div className="accountRow">
            <h2>История</h2>
            <select
              aria-label="Фильтр операций"
              value={filter}
              onChange={(event) => setFilter(Number(event.target.value))}
            >
              {OPERATION_TYPES.map((type, index) => (
                <option value={index} key={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          {rows.length === 0 && <p>Таких операций пока нет.</p>}
          {rows.map(({ type, detail, amount }, index) => (
            <div className="bankRow" key={index}>
              <ArrowRightLeft size={19} />
              <div>
                {OPERATION_TYPES[type]}
                <small>{detail}</small>
              </div>
              <b>{amount} АР</b>
            </div>
          ))}
        </section>
      </div>
      <dialog ref={dialogRef} className="transfer">
        <form
          key={`${mode}-${activeCard}-${history.length}`}
          onSubmit={handleTransfer}
        >
          <div className="accountRow">
            <h2>{mode === 1 ? OPERATION_TYPES[1] : "Перевод игроку"}</h2>
            <button
              type="button"
              aria-label="Закрыть"
              onClick={() => dialogRef.current?.close()}
            >
              <X />
            </button>
          </div>
          <small>
            Демо-перевод · {CARDS[activeCard]} · {activeFunds} АР
          </small>
          {activeFunds ? (
            <>
              <label>
                {mode === 1 ? "На карту" : "Ник игрока"}
                {mode === 1 ? (
                  <select name="target">
                    {CARDS.map(
                      (card, index) =>
                        index !== activeCard && (
                          <option key={card} value={index}>
                            {card}
                          </option>
                        ),
                    )}
                  </select>
                ) : (
                  <input
                    name="target"
                    required
                    pattern="[A-Za-z0-9_]{3,16}"
                    title="От 3 до 16 латинских букв, цифр или подчёркиваний"
                  />
                )}
              </label>
              <label>
                Сумма в АР
                <input
                  required
                  name="amount"
                  type="number"
                  min="1"
                  max={activeFunds}
                />
              </label>
              <Button type="submit">Перевести</Button>
            </>
          ) : (
            <>
              <p>
                На карте нет средств. Выбери карту с положительным балансом.
              </p>
              {funds.map(
                (value, index) =>
                  value > 0 && (
                    <Button key={index} onClick={() => selectCard(index)}>
                      {CARDS[index]} · {value} АР
                    </Button>
                  ),
              )}
            </>
          )}
        </form>
      </dialog>
    </div>
  );
}
