"use client";

import { ModalPresence, Modal, CopyModal } from "../components/ui/Modal";
import {
  Balance,
  Confirmation,
  TransferDetails,
  Recent,
  day,
  matches,
  bankTime,
  type Flight,
} from "./BankExtras";
import { useAccountResource } from "./AccountData";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { TransferDialog, type TransferDraft } from "./TransferDialog";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRightLeft,
  Check,
  Copy,
  Diamond,
  Send,
  X,
  Plus,
  Star,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Wallet,
  LockKeyhole,
  Wifi,
} from "lucide-react";
import { Select } from "../components/ui/Select";
import { Button } from "../components/ui/Button";
import { copyText } from "../utils/clipboard";
import { apiErrorMessage, apiSend } from "../lib/api";
import {
  BANK_CARD_COLORS,
  BANK_CARD_KINDS,
  BANK_CARD_LABELS,
  CARD_LIMIT,
  SPONSOR_CARD_KINDS,
} from "../lib/bank";
import { formatNumber } from "../lib/format";
import type { BankCardKind, BankOperation, BankState } from "../lib/types";
import { CardTilt } from "./DepthCard";
import { CardArt, CardModel } from "./CardArt";
import "./bank.css";

type TransferMode = "internal" | "external";
type HistoryFilter = "all" | "in" | "out" | "own";

const COPY_FEEDBACK_MS = 1600;

function operationKind(
  operation: BankOperation,
): Exclude<HistoryFilter, "all"> {
  if (operation.from) return "in";
  if (operation.to) return "out";
  return "own";
}

type BankProps = {
  name: string;
  isSponsor: boolean;
  active: boolean;
};

export function Bank({ name, isSponsor, active }: BankProps) {
  const {
    data,
    loading,
    error: loadError,
    reload,
    replace: applyState,
  } = useAccountResource((r) => r.bank, active);
  const [leaving, setLeaving] = useState<BankCardKind | null>(null);

  const [query, search] = useState("");
  const [operationDetails, setOperationDetails] =
    useState<BankOperation | null>(null);
  const [flight, confirmFlight] = useState<Flight | null>(null);
  const [fresh, issueEffect] = useState(false);
  function choose(kind: BankCardKind) {
    if (kind === selected?.kind) return;
    setLeaving(selected?.kind ?? null);
    setCopied(false);
    setSelectedKind(kind);
    issueEffect(false);
  }
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const error = actionError || loadError;
  function load() {
    setActionError("");
    void reload();
  }
  const [selectedKind, setSelectedKind] = useState<BankCardKind | null>(null);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const [issueOpen, setIssueOpen] = useState(false);
  const [issueKind, setIssueKind] = useState<BankCardKind>("emerald");
  const [issueError, setIssueError] = useState("");

  const [draft, setDraft] = useState<TransferDraft | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  const [manualNumber, manualCopy] = useState("");

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const cards = data
    ? [...data.cards].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : [];
  const total = cards.reduce((sum, card) => sum + card.balance, 0);
  const selected =
    cards.find((card) => card.kind === selectedKind) ??
    cards.find((card) => card.isMain) ??
    cards[0];
  function canIssue(kind: BankCardKind): boolean {
    return (
      !cards.some((card) => card.kind === kind) &&
      (isSponsor || !SPONSOR_CARD_KINDS.has(kind))
    );
  }

  const designs = BANK_CARD_KINDS.filter((kind) => canIssue(kind));

  const displayKind: BankCardKind = selected?.kind ?? selectedKind ?? "emerald";
  const [privateMode, hide] = useState(false);
  const money = (amount: number) =>
    privateMode ? "••••" : formatNumber(amount);

  useEffect(() => {
    if (!active) {
      setOperationDetails(null);
      confirmFlight(null);
      setIssueOpen(false);
      manualCopy("");
      setDraft(null);
    }
  }, [active]);

  async function send(path: string, body: unknown): Promise<boolean> {
    if (saving) return false;
    setSaving(true);
    setActionError("");
    try {
      const next = await apiSend<BankState>(path, "POST", body);
      applyState(next);
      return true;
    } catch (actionError) {
      setActionError(apiErrorMessage(actionError));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function copyNumber(number: string) {
    const ok = await copyText(number);
    if (!ok) {
      manualCopy(number);
      return;
    }
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(
      () => setCopied(false),
      COPY_FEEDBACK_MS,
    );
  }

  function openIssue() {
    setIssueError("");
    const first = designs[0] ?? "emerald";
    setIssueKind(first);
    setIssueOpen(true);
  }

  async function submitIssue() {
    if (saving || !canIssue(issueKind) || cards.length >= CARD_LIMIT) return;
    setIssueError("");
    setSaving(true);
    try {
      const next = await apiSend<BankState>("/api/me/bank/cards", "POST", {
        kind: issueKind,
      });
      applyState(next);
      choose(issueKind);
      issueEffect(true);
      setIssueOpen(false);
    } catch (issueFailure) {
      setIssueError(apiErrorMessage(issueFailure));
    } finally {
      setSaving(false);
    }
  }

  function openTransfer(mode: TransferMode, number = "") {
    if (selected) setDraft({ mode, number, from: selected });
  }
  const visibleOperations = (data?.operations ?? []).filter(
    (operation) =>
      (filter === "all" || operationKind(operation) === filter) &&
      matches(operation, query),
  );

  const issued = cards.find((card) => card.kind === issueKind);
  const canCreateCard = cards.length < CARD_LIMIT && designs.length > 0;

  return (
    <div className="tabPane wallet">
      <div className="accountRow">
        <h1>Банк</h1>
        <small>
          <Diamond size={17} />
          Алмазная руда · АР
        </small>
      </div>

      {error && !data && (
        <p role="alert">
          {error}{" "}
          <button type="button" onClick={() => load()}>
            Повторить
          </button>
        </p>
      )}
      {loading && !data && <PageSkeleton view="bank" />}

      {data && (
        <>
          {error && (
            <p role="alert">
              {error}{" "}
              <button type="button" onClick={() => load()}>
                Обновить
              </button>
            </p>
          )}
          <div className="walletTop">
            <div className="walletSummary">
              <button
                className="walletPrivacy"
                type="button"
                aria-label={privateMode ? "Показать суммы" : "Скрыть суммы"}
                onClick={() => hide(!privateMode)}
              >
                Общий баланс{" "}
                {privateMode ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
              <strong>
                {privateMode ? "••••" : <Balance value={total} />} <em>АР</em>
              </strong>
              {selected ? (
                <div className="walletCurrent">
                  <span>
                    {BANK_CARD_LABELS[selected.kind]} ·{" "}
                    {privateMode ? (
                      "••••"
                    ) : (
                      <Balance value={selected.balance} />
                    )}{" "}
                    АР
                  </span>
                  <button
                    disabled={saving || selected.isMain}
                    onClick={() =>
                      send("/api/me/bank/cards/main", { id: selected.id })
                    }
                  >
                    <Star
                      size={15}
                      fill={selected.isMain ? "currentColor" : "none"}
                    />
                    {selected.isMain ? "Основная" : "Сделать основной"}
                  </button>
                </div>
              ) : (
                <p>Выпусти первую карту для переводов.</p>
              )}
              <div className="walletActions">
                {selected && (
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={() => openTransfer("external")}
                    startIcon={<Send size={16} />}
                  >
                    Перевести
                  </Button>
                )}
                {cards.length > 1 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => openTransfer("internal")}
                    startIcon={<ArrowRightLeft size={16} />}
                  >
                    Между картами
                  </Button>
                )}
                {!selected && (
                  <Button onClick={openIssue} startIcon={<Plus size={16} />}>
                    Выпустить карту
                  </Button>
                )}
              </div>
            </div>
            <div className="walletStage" data-stack={cards.length > 1}>
              <div className="deckViewport">
                {(cards.length ? cards : [undefined]).map((card, index) => {
                  const kind = card?.kind ?? displayKind;
                  const front = kind === displayKind;
                  const depth = front
                    ? 0
                    : (index - cards.indexOf(selected) + cards.length) %
                      cards.length;
                  return (
                    <div
                      key={kind}
                      className={front ? "deckSheet cardArrival" : "deckSheet"}
                      data-returning={!front && leaving === kind}
                      data-fresh={front && fresh}
                      style={
                        {
                          "--depth": depth,
                          "--rest": front
                            ? "translate3d(0,0,0) scale(1)"
                            : "translate3d(0," +
                              -(depth * 16 + 12) +
                              "px," +
                              -depth * 12 +
                              "px) scale(" +
                              (1 - depth * 0.019) +
                              ")",
                        } as CSSProperties
                      }
                      onAnimationEnd={(e) => {
                        if (e.animationName === "materialize")
                          issueEffect(false);
                        if (e.animationName === "returnToDeck")
                          setLeaving((current) =>
                            current === kind ? null : current,
                          );
                      }}
                    >
                      {!front && (
                        <button
                          type="button"
                          className="stackLayer"
                          aria-label={"Выбрать карту " + BANK_CARD_LABELS[kind]}
                          onClick={() => choose(kind)}
                        />
                      )}
                      <div inert={!front} className="sheetContent">
                        <CardTilt className="bankPlastic">
                          <CardArt kind={kind} />
                          {front && selected && cards.length > 1 && (
                            <button
                              type="button"
                              className="nextPlastic"
                              aria-label="Следующая карта"
                              onClick={() =>
                                choose(
                                  cards[
                                    (cards.indexOf(selected) + 1) % cards.length
                                  ].kind,
                                )
                              }
                            />
                          )}
                          <div className="walletBrand">
                            <Diamond size={20} />
                            Lumona
                          </div>
                          <div className="walletChip">
                            <i />
                            <Wifi size={18} style={{ rotate: "90deg" }} />
                          </div>
                          {card ? (
                            <div className="cardNumber">
                              <span>№ {card.number}</span>
                              <button
                                type="button"
                                aria-label="Скопировать номер карты"
                                onClick={() => copyNumber(card.number)}
                              >
                                {front && copied ? (
                                  <Check size={16} />
                                ) : (
                                  <Copy size={16} />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="cardPending">
                              Номер после выпуска
                            </span>
                          )}
                          <div className="walletOwner">
                            <span>{name}</span>
                            <b className="cardDetails">
                              <i
                                style={{
                                  backgroundColor: BANK_CARD_COLORS[kind],
                                }}
                              />
                              {BANK_CARD_LABELS[kind]}
                            </b>
                          </div>
                        </CardTilt>
                      </div>
                    </div>
                  );
                })}
              </div>
              {cards.length > 1 && (
                <div className="deckControls">
                  {cards.map((c) => (
                    <button
                      key={c.kind}
                      aria-pressed={c === selected}
                      aria-label={BANK_CARD_LABELS[c.kind]}
                      onClick={() => choose(c.kind)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
          {selected && (
            <Recent
              operations={data.operations}
              pick={(number) => openTransfer("external", number)}
            />
          )}
          <div className="walletGrid">
            <section>
              <div className="accountRow">
                <h2>Мои карты</h2>
                <small>
                  {cards.length} из {CARD_LIMIT}
                </small>
              </div>
              {cards.map((card) => (
                <button
                  type="button"
                  key={card.kind}
                  className="bankChoice"
                  aria-pressed={card.kind === displayKind}
                  onClick={() => {
                    choose(card.kind);
                  }}
                >
                  <span className="walletMini">
                    <CardArt kind={card.kind} />
                  </span>
                  <div>
                    {BANK_CARD_LABELS[card.kind]}
                    <small>
                      № {card.number}
                      {card.isMain ? " · основная" : ""}
                    </small>
                  </div>
                  <b>
                    {privateMode ? "••••" : <Balance value={card.balance} />} АР
                  </b>
                </button>
              ))}
              {canCreateCard && (
                <button
                  type="button"
                  className="walletAdd"
                  disabled={saving}
                  onClick={openIssue}
                >
                  <Plus size={18} />
                  Новая карта
                </button>
              )}
            </section>
            <section>
              <div className="accountRow">
                <h2>Операции</h2>
                <Select<HistoryFilter>
                  variant="compact"
                  label="Фильтр операций"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    {
                      value: "all",
                      label: "Все операции",
                      content: (
                        <>
                          <Wallet />
                          Все операции
                        </>
                      ),
                    },
                    {
                      value: "in",
                      label: "Входящие",
                      content: (
                        <>
                          <ArrowDownLeft />
                          Входящие
                        </>
                      ),
                    },
                    {
                      value: "out",
                      label: "Исходящие",
                      content: (
                        <>
                          <ArrowUpRight />
                          Исходящие
                        </>
                      ),
                    },
                    {
                      value: "own",
                      label: "Между картами",
                      content: (
                        <>
                          <ArrowRightLeft />
                          Между картами
                        </>
                      ),
                    },
                  ]}
                />
              </div>
              {data.operations.length > 0 && (
                <input
                  className="opQuery"
                  type="search"
                  aria-label="Поиск по последним операциям"
                  placeholder="Последние 12 · ник, номер или сумма"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              {!visibleOperations.length && (
                <p className="walletEmpty">
                  <Wallet size={30} />
                  {data.operations.length
                    ? "Таких операций пока нет."
                    : "Пока нет операций."}
                </p>
              )}
              {visibleOperations.map((operation, index) => {
                const kind = operationKind(operation);
                const title =
                  kind === "in" && operation.from
                    ? `От @${operation.from.nickname}`
                    : kind === "out" && operation.to
                      ? `Перевод @${operation.to.nickname}`
                      : "Между картами";
                const partyNumber =
                  kind === "in"
                    ? operation.from?.number
                    : kind === "out"
                      ? operation.to?.number
                      : null;
                const sign = kind === "in" ? "+" : kind === "out" ? "−" : "";
                return (
                  <div key={operation.id}>
                    {(!index ||
                      day(visibleOperations[index - 1].at) !==
                        day(operation.at)) && (
                      <h3 className="opDay">{day(operation.at)}</h3>
                    )}
                    <button
                      type="button"
                      className="bankRow"
                      data-flow={kind}
                      onClick={() => setOperationDetails(operation)}
                    >
                      <span>
                        {kind === "in" ? (
                          <ArrowDownLeft />
                        ) : kind === "out" ? (
                          <ArrowUpRight />
                        ) : (
                          <ArrowRightLeft />
                        )}
                      </span>
                      <div>
                        {title}
                        <small>
                          {BANK_CARD_LABELS[operation.fromId]} →{" "}
                          {BANK_CARD_LABELS[operation.toId]}
                          {partyNumber ? ` · № ${partyNumber}` : ""} ·{" "}
                          {bankTime(operation.at)}
                        </small>
                      </div>
                      <b>
                        {sign}
                        {money(operation.amount)} АР
                      </b>
                    </button>
                  </div>
                );
              })}
            </section>
          </div>
        </>
      )}

      <ModalPresence>
        {active && operationDetails && (
          <TransferDetails
            key="operationDetails"
            cards={cards}
            name={name}
            op={operationDetails}
            close={() => setOperationDetails(null)}
          />
        )}
        {active && flight && (
          <Confirmation
            key="success"
            flight={flight}
            close={() => confirmFlight(null)}
          />
        )}
        {manualNumber && (
          <CopyModal
            key="copy"
            value={manualNumber}
            label="Номер карты"
            onClose={() => manualCopy("")}
          />
        )}
      </ModalPresence>
      <Modal
        variant="issue"
        label="Выпуск карты"
        open={issueOpen}
        locked={saving}
        onClose={() => setIssueOpen(false)}
      >
        <div className="walletCrest">
          <CardModel kind={issueKind} />
        </div>
        <div className="walletScroll">
          <div className="accountRow">
            <h2>Выпуск карты</h2>
            <button
              type="button"
              aria-label="Закрыть"
              disabled={saving}
              onClick={() => setIssueOpen(false)}
            >
              <X />
            </button>
          </div>
          {issueOpen && (
            <>
              <div className="designStudio">
                <div className="designAside">
                  <div className="walletPreview" key={issueKind}>
                    <CardArt kind={issueKind} />
                    <b>Lumona</b>
                    <span>
                      {issued ? "№ " + issued.number : "Номер после выпуска"}
                    </span>
                    <strong>{BANK_CARD_LABELS[issueKind]}</strong>
                  </div>
                  <p>
                    Выпущено {cards.length} из {CARD_LIMIT} карт. Каждый дизайн
                    можно выбрать один раз.
                  </p>
                </div>
                <div
                  className="bankDesigns"
                  role="group"
                  aria-label="Дизайн карты"
                >
                  {BANK_CARD_KINDS.map((kind) => {
                    const taken = cards.some((card) => card.kind === kind);
                    const sponsorOnly =
                      SPONSOR_CARD_KINDS.has(kind) && !isSponsor;
                    const disabled = taken || sponsorOnly;
                    return (
                      <button
                        type="button"
                        key={kind}
                        className="bankDesign"
                        aria-pressed={issueKind === kind}
                        disabled={saving}
                        title={
                          taken
                            ? "Карта уже выпущена"
                            : sponsorOnly
                              ? "Доступно только спонсорам"
                              : BANK_CARD_LABELS[kind]
                        }
                        onClick={() => setIssueKind(kind)}
                      >
                        <span className="designIcon">
                          <CardModel kind={kind} />
                          {disabled ? (
                            <LockKeyhole />
                          ) : issueKind === kind ? (
                            <Check />
                          ) : null}
                        </span>
                        <span>
                          {BANK_CARD_LABELS[kind]}
                          {taken ? " · есть" : sponsorOnly ? " · спонсор" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {issueError && <p role="alert">{issueError}</p>}
              <Button
                type="button"
                disabled={saving || !canIssue(issueKind)}
                onClick={submitIssue}
              >
                {canIssue(issueKind)
                  ? "Выпустить · " + BANK_CARD_LABELS[issueKind]
                  : cards.some((c) => c.kind === issueKind)
                    ? "Уже выпущена"
                    : "Только для спонсоров"}
              </Button>
            </>
          )}
        </div>
      </Modal>

      <ModalPresence>
        {active && draft && (
          <TransferDialog
            draft={draft}
            cards={cards}
            close={() => setDraft(null)}
            complete={(next, flight) => {
              applyState(next);
              setDraft(null);
              confirmFlight(flight);
            }}
          />
        )}
      </ModalPresence>
    </div>
  );
}
