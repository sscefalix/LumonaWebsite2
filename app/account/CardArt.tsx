import { BANK_CARD_COLORS } from "../lib/bank";
import type { BankCardKind } from "../lib/types";

export function CardModel({ kind }: { kind: BankCardKind }) {
  return (
    <img
      key={kind}
      alt=""
      draggable={false}
      src={`/images/cards/${kind}.webp`}
      className="cardModel"
    />
  );
}

export function CardArt({ kind }: { kind: BankCardKind }) {
  return (
    <span
      className="walletArt"
      aria-hidden="true"
      data-material={kind}
      style={{ color: BANK_CARD_COLORS[kind] }}
    >
      <CardModel kind={kind} />
    </span>
  );
}
