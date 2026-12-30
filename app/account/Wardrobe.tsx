"use client";
import { useAccountResource } from "./AccountData";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { useMemo, useState } from "react";
import {
  Check,
  History,
  LockKeyhole,
  RotateCcw,
  ShoppingBag,
  Star,
  Trash2,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { apiErrorMessage, apiSend } from "../lib/api";
import { formatDateTime } from "../lib/format";
import type {
  Outfit,
  WardrobeItem,
  WardrobeSlot,
  WardrobeState,
} from "../lib/types";
import { WardrobePreview } from "./WardrobePreview";
import "./wardrobe.css";

type WardrobeTab = WardrobeSlot | "sets";

const TABS: readonly {
  key: WardrobeTab;
  label: string;
  cover: string;
}[] = [
  { key: "hat", label: "Головные уборы", cover: "shop-headwear" },
  { key: "pet", label: "Питомцы", cover: "shop-pets" },
  { key: "accessory", label: "Аксессуары", cover: "shop-accessories" },
  { key: "wings", label: "Крылья", cover: "shop-wings" },
  { key: "trail", label: "Следы", cover: "shop-trails" },
  { key: "sets", label: "Наборы", cover: "shop-sponsor" },
];

const RARITY_LABELS: Record<string, string> = {
  common: "Обычный",
  uncommon: "Необычный",
  rare: "Редкий",
  epic: "Эпический",
  legendary: "Легендарный",
  mythic: "Мифический",
  exclusive: "Эксклюзивный",
};

function sameOutfit(a: Outfit, b: Outfit, items: WardrobeItem[]): boolean {
  return items.every((item) => (a[item.slot] ?? "") === (b[item.slot] ?? ""));
}

export function Wardrobe({ player }: { player: string }) {
  const {
    data,
    loading,
    error,
    reload: load,
    replace: setData,
  } = useAccountResource((r) => r.wardrobe);
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<WardrobeTab>("hat");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [selected, setSelected] = useState("");
  const [preview, setDraft] = useState<Outfit | null>(null);
  const draft = preview ?? data?.equipped ?? {};
  const [presetName, setPresetName] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const currentTab = TABS.find((item) => item.key === tab) ?? TABS[0];
  const items = data?.items ?? [];
  const owned = useMemo(() => new Set(data?.owned ?? []), [data?.owned]);
  const visibleItems = useMemo(() => {
    if (!data || tab === "sets") return [];
    return data.items.filter(
      (item) =>
        item.slot === tab &&
        (!favoritesOnly || data.favorites.includes(item.id)) &&
        (!ownedOnly || owned.has(item.id)),
    );
  }, [data, tab, favoritesOnly, ownedOnly, owned]);
  const currentItem = items.find((item) => item.id === selected) ?? null;
  const locked = Object.values(draft).some(
    (id) => Boolean(id) && !owned.has(id as string),
  );
  const changed = data ? !sameOutfit(draft, data.equipped, data.items) : false;

  function tryItem(item: WardrobeItem) {
    setSelected(item.id);
    setDraft((previous) => ({ ...(previous ?? draft), [item.slot]: item.id }));
    setActionError("");
  }

  function removeFromDraft() {
    if (tab === "sets") {
      setDraft({});
      return;
    }
    setDraft((previous) => {
      const next = { ...(previous ?? draft) };
      delete next[tab];
      return next;
    });
    setSelected("");
  }

  function tryOutfit(outfit: Outfit) {
    setDraft({ ...outfit });
    setSelected("");
    setHistoryOpen(false);
  }

  function describe(outfit: Outfit): string {
    const names = items
      .filter((item) => outfit[item.slot] === item.id)
      .map((item) => item.name);
    return names.join(" · ") || "Без косметики";
  }

  async function sync(
    action: "favorite" | "equip" | "preset" | "delete",
    name = "",
  ) {
    if (!data || saving) return;
    setSaving(true);
    setActionError("");
    try {
      const next = await apiSend<WardrobeState>("/api/me/wardrobe", "PUT", {
        action,
        revision: data.revision,
        name,
        item: selected,
        outfit: action === "equip" || action === "preset" ? draft : {},
      });
      setData(next);
      if (action === "equip") setDraft(null);
      if (action === "preset") setPresetName("");
    } catch (syncError) {
      setActionError(apiErrorMessage(syncError));
      if (
        syncError instanceof Error &&
        "status" in syncError &&
        (syncError as { status?: number }).status === 409
      ) {
        setDraft(null);
        void load();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading && !data) {
    return <PageSkeleton view="wardrobe" />;
  }
  if (error && !data) {
    return (
      <p role="alert">
        {error}{" "}
        <button type="button" onClick={() => load()}>
          Повторить
        </button>
      </p>
    );
  }
  if (!data) return null;

  return (
    <div className="wr">
      <div className="wrHeader">
        <span className="wrCount">
          Доступно {data.owned.length} из {items.length}
        </span>
        <Button
          size="sm"
          variant="secondary"
          startIcon={<History size={16} />}
          onClick={() => setHistoryOpen((open) => !open)}
        >
          История
        </Button>
      </div>

      {historyOpen && (
        <section className="wrHistory" aria-label="История образов">
          <div className="accountRow">
            <h3>История образов</h3>
          </div>
          {!data.history.length && (
            <p>Здесь появятся последние сохранённые образы.</p>
          )}
          {data.history.map((entry) => (
            <button
              type="button"
              className="wrHistoryRow"
              key={entry.at}
              onClick={() => tryOutfit(entry.outfit)}
            >
              <small>{formatDateTime(entry.at)}</small>
              <span>{describe(entry.outfit)}</span>
            </button>
          ))}
        </section>
      )}

      <div className="wrTabs" role="tablist" aria-label="Разделы гардероба">
        {TABS.map((entry) => (
          <button
            type="button"
            role="tab"
            key={entry.key}
            aria-selected={tab === entry.key}
            aria-pressed={tab === entry.key}
            onClick={() => {
              setTab(entry.key);
              setSelected("");
              setActionError("");
            }}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="wrLayout">
        <section className="wrCatalog">
          <div
            className="wrCover"
            style={{
              backgroundImage: `url(/images/artwork/${currentTab.cover}.webp)`,
            }}
          >
            <h3>{currentTab.label}</h3>
          </div>

          {tab !== "sets" ? (
            <>
              <div className="wrFilters">
                <button
                  type="button"
                  aria-pressed={favoritesOnly}
                  onClick={() => setFavoritesOnly((value) => !value)}
                >
                  <Star size={15} />
                  Избранное
                </button>
                <button
                  type="button"
                  aria-pressed={ownedOnly}
                  onClick={() => setOwnedOnly((value) => !value)}
                >
                  Только мои
                </button>
              </div>
              <div className="wrGrid">
                {visibleItems.map((item) => {
                  const isOwned = owned.has(item.id);
                  const isEquipped = data.equipped[item.slot] === item.id;
                  const isFavorite = data.favorites.includes(item.id);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      className="wrSlot"
                      data-rarity={item.rarity}
                      aria-label={`${item.name}${isOwned ? "" : ", только примерка"}`}
                      aria-pressed={draft[item.slot] === item.id}
                      title={item.name}
                      onClick={() => tryItem(item)}
                    >
                      <img src={`/images/cosmetics/${item.id}.png`} alt="" />
                      {!isOwned ? (
                        <LockKeyhole className="wrCorner" size={15} />
                      ) : isEquipped ? (
                        <Check className="wrCorner wrOwned" size={16} />
                      ) : null}
                      {isFavorite && (
                        <Star className="wrFavoriteMark" size={14} />
                      )}
                    </button>
                  );
                })}
              </div>
              {!visibleItems.length && <p>По этим фильтрам предметов нет.</p>}
              {currentItem ? (
                <div className="wrItemInfo" data-rarity={currentItem.rarity}>
                  <div>
                    <strong>
                      {currentItem.name}{" "}
                      <small>
                        {RARITY_LABELS[currentItem.rarity] ??
                          currentItem.rarity}
                      </small>
                    </strong>
                    <p>{currentItem.description}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    iconOnly
                    aria-label={
                      data.favorites.includes(currentItem.id)
                        ? "Убрать из избранного"
                        : "В избранное"
                    }
                    aria-pressed={data.favorites.includes(currentItem.id)}
                    disabled={saving}
                    onClick={() => sync("favorite")}
                  >
                    <Star size={18} />
                  </Button>
                </div>
              ) : (
                <p>
                  Выбери предмет для примерки. Замок означает, что он пока
                  недоступен.
                </p>
              )}
            </>
          ) : (
            <>
              <form
                className="wrPresetForm"
                onSubmit={(event) => {
                  event.preventDefault();
                  sync("preset", presetName.trim());
                }}
              >
                <input
                  aria-label="Название набора"
                  placeholder="Название набора"
                  maxLength={32}
                  value={presetName}
                  onChange={(event) => setPresetName(event.target.value)}
                />
                <Button
                  size="sm"
                  type="submit"
                  variant="secondary"
                  disabled={
                    saving ||
                    !presetName.trim() ||
                    Object.keys(draft).length === 0
                  }
                >
                  Сохранить
                </Button>
              </form>
              <p>
                Собери образ во вкладках и сохрани его здесь. Одинаковое
                название обновит набор.
              </p>
              <div className="wrPresets">
                {data.presets.map((preset) => (
                  <div className="wrPresetRow" key={preset.name}>
                    <button
                      type="button"
                      onClick={() => tryOutfit(preset.outfit)}
                    >
                      <strong>{preset.name}</strong>
                      <small>{describe(preset.outfit)}</small>
                    </button>
                    <Button
                      size="sm"
                      variant="secondary"
                      iconOnly
                      aria-label={`Удалить ${preset.name}`}
                      disabled={saving}
                      onClick={() => sync("delete", preset.name)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
                {!data.presets.length && <p>Сохранённых наборов пока нет.</p>}
              </div>
            </>
          )}
        </section>

        <aside className="wrPreview">
          <WardrobePreview player={player} outfit={draft} />
          <small>
            Примерка · {player}
            {draft.trail ? ` · ${describe({ trail: draft.trail })}` : ""}
          </small>
        </aside>
      </div>

      <div className="wrActions">
        <Button
          size="sm"
          variant="secondary"
          disabled={
            tab === "sets" ? Object.keys(draft).length === 0 : !draft[tab]
          }
          onClick={removeFromDraft}
        >
          Снять{tab === "sets" ? " всё" : ""}
        </Button>
        {locked ? (
          <Button size="sm" href="/shop" startIcon={<ShoppingBag size={16} />}>
            В магазин
          </Button>
        ) : (
          <Button
            size="sm"
            disabled={saving || !changed}
            onClick={() => sync("equip")}
          >
            {saving ? "Сохранение…" : "Сохранить образ"}
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          startIcon={<RotateCcw size={15} />}
          disabled={!changed || saving}
          onClick={() => {
            setDraft(null);
            setSelected("");
            setActionError("");
          }}
        >
          Сбросить примерку
        </Button>
      </div>
      {actionError && <p role="alert">{actionError}</p>}
      <p className="wrNote">
        {locked ? "Закрытые предметы можно только примерить. " : ""}
        Образ сохраняется в кабинете. Синхронизация с Minecraft пока не
        подключена.
      </p>
    </div>
  );
}
