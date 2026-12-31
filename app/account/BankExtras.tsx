import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Modal } from "../components/ui/Modal";
import { Check, ArrowDown, X } from "lucide-react";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { formatDateLong, formatNumber, skinUrlForPlayer } from "../lib/format";
import type { BankCardKind, BankOperation, BankCard } from "../lib/types";
import { BANK_CARD_LABELS as labels } from "../lib/bank";
import { CardArt, CardModel } from "./CardArt";

export function Balance({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [current, set] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const start = last.current;
    if (start === value) return;
    if (reduce) {
      set(value);
      last.current = value;
      return;
    }
    const t = performance.now();
    let frame = 0;
    function tick(now: number) {
      const p = Math.max(0, 1 - (now - t) / 620);
      last.current = Math.round(value + (start - value) * p ** 3);
      set(last.current);
      if (p > 0) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce]);
  return <>{formatNumber(current)}</>;
}

export function Recent({
  operations,
  pick,
}: {
  operations: BankOperation[];
  pick: (number: string) => void;
}) {
  const people = operations
    .flatMap((o) => (o.to ? [o.to] : []))
    .filter((p, i, a) => a.findIndex((v) => v.number === p.number) === i);
  if (!people.length) return null;
  return (
    <div className="recentPay">
      <h2>Быстрый перевод</h2>
      <div>
        {people.map((p) => (
          <button key={p.number} onClick={() => pick(p.number)}>
            <Avatar skin={skinUrlForPlayer(p.nickname)} />
            <span>
              {p.nickname}
              <small>№ {p.number}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export const bankTime = (at: string) =>
  new Date(at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" });
export function day(at: string) {
  const d = formatDateLong(at);
  if (d === formatDateLong(Date.now())) return "Сегодня";
  if (d === formatDateLong(Date.now() - 86400000)) return "Вчера";
  return d;
}
export function matches(o: BankOperation, q: string) {
  return [
    o.from?.nickname,
    o.from?.number,
    o.to?.nickname,
    o.to?.number,
    labels[o.fromId],
    labels[o.toId],
    o.amount,
    o.id,
    bankTime(o.at),
    day(o.at),
  ]
    .join(" ")
    .toLowerCase()
    .includes(q.trim().toLowerCase().replace(/^@/, ""));
}

export type Flight = {
  from: BankCardKind;
  to: BankCardKind;
  amount: number;
  recipient: string;
};
export function Confirmation({
  flight,
  close,
}: {
  flight: Flight;
  close: () => void;
}) {
  return (
    <Modal variant="success" label="Перевод выполнен" onClose={close}>
      <div className="walletScroll">
        <div className="settlement" aria-hidden>
          <div className="transferPair">
            <span className="walletMini">
              <CardArt kind={flight.from} />
            </span>
            <span className="walletMini">
              <CardArt kind={flight.to} />
            </span>
          </div>
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} style={{ animationDelay: 360 + i * 115 + "ms" }}>
              <CardModel kind="diamond" />
            </i>
          ))}
          <div className="paymentSeal">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ rotate: i * 30 + "deg" }} />
            ))}
            <Check strokeWidth={3.5} />
          </div>
        </div>
        <div className="paymentSummary">
          <h2>Перевод выполнен</h2>
          <strong>
            {formatNumber(flight.amount)} <span>АР</span>
          </strong>
          <p>{flight.recipient}</p>
        </div>
        <Button fullWidth onClick={close}>
          Готово
        </Button>
      </div>
    </Modal>
  );
}

export function TransferDetails({
  op,
  cards,
  name,
  close,
}: {
  op: BankOperation;
  cards: BankCard[];
  name: string;
  close: () => void;
}) {
  const parties = (["from", "to"] as const).map((side) => {
    const kind = side === "from" ? op.fromId : op.toId;
    const party = op[side];
    const number =
      party?.number ?? cards.find((card) => card.kind === kind)?.number;
    return {
      side,
      kind,
      title: side === "from" ? "Отправитель" : "Получатель",
      owner: party?.nickname ?? name,
      card: labels[kind] + (number ? " · № " + number : ""),
    };
  });
  return (
    <Modal variant="details" label="Детали перевода" onClose={close}>
      <div className="walletScroll">
        <div className="accountRow">
          <h2>Детали перевода</h2>
          <button type="button" aria-label="Закрыть" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <div className="transferTotal">
          <div>
            <span>
              {op.from
                ? "Входящий перевод"
                : op.to
                  ? "Исходящий перевод"
                  : "Между картами"}
            </span>
            <strong data-credit={!!op.from}>
              {op.from ? "+" : op.to ? "−" : ""}
              {formatNumber(op.amount)} <em>АР</em>
            </strong>
            <small>
              <Check size={15} strokeWidth={3} />
              Выполнено
            </small>
          </div>
          <CardModel kind="diamond" />
        </div>
        <div className="transferPath">
          {parties.map((p) => (
            <div key={p.side} className="transferParty">
              <span className="walletMini">
                <CardArt kind={p.kind} />
              </span>
              <div>
                <small>{p.title}</small>
                <strong>{p.owner}</strong>
                <span>{p.card}</span>
              </div>
            </div>
          ))}
          <ArrowDown aria-hidden size={16} />
        </div>
        <dl>
          <div>
            <dt>Дата и время</dt>
            <dd>{bankTime(op.at)} МСК</dd>
          </div>
          <div>
            <dt>Номер операции</dt>
            <dd>{op.id}</dd>
          </div>
        </dl>
      </div>
    </Modal>
  );
}
