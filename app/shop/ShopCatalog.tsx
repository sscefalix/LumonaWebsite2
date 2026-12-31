"use client";
import { Modal } from "../components/ui/Modal";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  ChevronRight,
  Plus,
  CreditCard,
  ShoppingBag,
  Boxes,
  Box,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { ApiError, apiErrorMessage, apiFetch, apiSend } from "../lib/api";
import { formatPrice } from "../lib/format";
import {
  CART_LIMIT,
  cartProducts,
  cartTotals,
  cosmeticCatalog,
  cosmeticSections,
  type ShopBundle,
} from "../lib/shop";
import type { PromoResult, ShopItem } from "../lib/types";

const REFRESH_INTERVAL_MS = 60_000;

function categoryArt(label: string) {
  if (/крыл/i.test(label)) return "wings";
  if (/питом/i.test(label)) return "pets";
  if (/след/i.test(label)) return "trails";
  if (/голов|шляп|шапк/i.test(label)) return "headwear";
  if (/крас|цвет/i.test(label)) return "dye";
  return "accessories";
}

type AppliedPromo = PromoResult & { code: string };

type Offer = { name: string; discount: number; minimum: number; count: number };

function offersFrom(products: ShopItem[]): Offer[] {
  const map = new Map<string, Offer>();
  for (const product of products) {
    if (!product.promotion || !product.discount) continue;
    const current = map.get(product.promotion);
    if (current) {
      current.count += 1;
      current.minimum = Math.min(current.minimum, product.discount);
      current.discount = Math.max(current.discount, product.discount);
    } else {
      map.set(product.promotion, {
        name: product.promotion,
        discount: product.discount,
        minimum: product.discount,
        count: 1,
      });
    }
  }
  return Array.from(map.values());
}

function ProductAction({
  product,
  inCart,
  grouped,
  onSelect,
}: {
  product: ShopItem;
  inCart: boolean;
  grouped?: boolean;
  onSelect: (item: ShopItem) => void;
}) {
  return (
    <div className="shopCardFooter">
      <div className="shopPrice">
        <strong>{formatPrice(product.price)}</strong>
        {product.old_price && product.old_price > product.price ? (
          <s>{formatPrice(product.old_price)}</s>
        ) : null}
      </div>
      <Button
        fullWidth
        size="sm"
        startIcon={inCart ? <Check size={16} /> : <ShoppingBag size={16} />}
        variant={inCart ? "secondary" : "primary"}
        onClick={() => onSelect(product)}
      >
        {inCart ? "В корзине" : grouped ? "Выбрать вариант" : "В корзину"}
      </Button>
    </div>
  );
}
function ProductPreview({ product }: { product: ShopItem }) {
  return (
    <div className="shopPreview">
      {product.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image} alt="" loading="lazy" />
      ) : (
        <img src="/images/lantern.png" alt="" className="shopFallback" />
      )}
      {product.discount ? (
        <span className="shopDiscount">−{product.discount}%</span>
      ) : null}
    </div>
  );
}

function BundlePreview({ bundle }: { bundle: ShopBundle }) {
  if (!bundle.preview.length) {
    return (
      <div className="shopPreview">
        {bundle.product.image ? (
          <img src={bundle.product.image} alt="" loading="lazy" />
        ) : (
          <img src="/images/lantern.png" alt="" className="shopFallback" />
        )}
        {bundle.product.discount ? (
          <span className="shopDiscount">−{bundle.product.discount}%</span>
        ) : null}
      </div>
    );
  }
  return (
    <div className="shopPreview shopBundlePreview">
      {bundle.preview.slice(0, 6).map((item) => (
        <span key={item.model} title={item.name}>
          <img
            src={`/images/cosmetics/${item.model}.png`}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        </span>
      ))}
      {bundle.savingsPercent > 0 && (
        <span className="shopDiscount shopSavings">
          −{bundle.savingsPercent}%
        </span>
      )}
    </div>
  );
}

export function ShopCatalog({ defaultUsername }: { defaultUsername: string }) {
  const reduce = useReducedMotion();
  const [products, setProducts] = useState<ShopItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"singles" | "bundles">("singles");
  const [category, setCategory] = useState<number | null | "all">("all");
  const [breakdownId, setBreakdownId] = useState<number | null>(null);
  const [cartIds, setCartIds] = useState<number[]>([]);
  const [optionsGroup, setOptionsGroup] = useState<ShopItem[] | null>(null);
  const [notice, setNotice] = useState("");

  const [cartOpen, setCartOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [applied, setApplied] = useState<AppliedPromo | null>(null);
  const [promoError, setPromoError] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [username, setUsername] = useState(defaultUsername);
  const [email, setEmail] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [paying, setPaying] = useState(false);

  const appliedRef = useRef<AppliedPromo | null>(null);
  const cartSignatureRef = useRef("");

  const load = useCallback((active?: () => boolean) => {
    apiFetch<ShopItem[]>("/api/shop/products")
      .then((items) => {
        if (active && !active()) return;
        setProducts(items);
        setError("");
      })
      .catch((loadError) => {
        if (active && !active()) return;
        setError(apiErrorMessage(loadError));
      })
      .finally(() => {
        if (!active || active()) setLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    load(() => active);
    const timer = window.setInterval(() => {
      if (!document.hidden) load(() => active);
    }, REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (!document.hidden) load(() => active);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const catalog = useMemo(() => cosmeticCatalog(products ?? []), [products]);
  const offers = useMemo(() => offersFrom(products ?? []), [products]);

  useEffect(() => {
    if (!products) return;
    if (
      mode === "singles" &&
      catalog.singles.length === 0 &&
      catalog.bundles.length > 0
    ) {
      setMode("bundles");
    } else if (
      mode === "bundles" &&
      catalog.bundles.length === 0 &&
      catalog.singles.length > 0
    ) {
      setMode("singles");
    }
  }, [products, catalog, mode]);

  useEffect(() => {
    appliedRef.current = applied;
  }, [applied]);

  const cart = useMemo(
    () => cartProducts(cartIds, products ?? []),
    [cartIds, products],
  );
  const totals = useMemo(() => cartTotals(cart), [cart]);
  const cartSignature = cart
    .map((item) => `${item.id}:${item.price}`)
    .join(",");

  useEffect(() => {
    if (cartSignatureRef.current === cartSignature) return;
    cartSignatureRef.current = cartSignature;
    const existing = appliedRef.current;
    if (!existing) return;
    if (!cart.length) {
      setApplied(null);
      return;
    }
    let active = true;
    apiSend<PromoResult>("/api/shop/promocode", "POST", {
      items: cart.map((item) => ({
        product_id: item.id,
        expected_price: item.price,
      })),
      promocode: existing.code,
    })
      .then((result) => {
        if (active) {
          setApplied({ ...result, code: existing.code });
          setPromoError("");
        }
      })
      .catch((promoFailure) => {
        if (!active) return;
        setApplied(null);
        setPromoError(apiErrorMessage(promoFailure));
      });
    return () => {
      active = false;
    };
  }, [cartSignature, cart]);

  const selectedBundle = breakdownId
    ? catalog.bundles.find((bundle) => bundle.product.id === breakdownId)
    : undefined;
  const baseSingles = selectedBundle ? selectedBundle.items : catalog.singles;
  const sections = cosmeticSections(baseSingles);
  const categories = cosmeticSections(
    mode === "bundles"
      ? catalog.bundles.map((bundle) => bundle.product)
      : baseSingles,
  );
  const effectiveCategory =
    category !== "all" && !categories.some((item) => item.id === category)
      ? "all"
      : category;

  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  }

  function openCart() {
    setCheckoutError("");
    setCartOpen(true);
  }

  function addToCart(product: ShopItem) {
    setOptionsGroup(null);
    if (cart.some((item) => item.id === product.id)) {
      openCart();
      return;
    }
    if (cart.length >= CART_LIMIT) {
      notify("Корзина заполнена. Удали товар, чтобы добавить новый.");
      openCart();
      return;
    }
    setCartIds([...cart.map((item) => item.id), product.id]);
    notify(`В корзине — ${product.name}`);
  }

  function showProduct(product: ShopItem) {
    if (cart.some((item) => item.id === product.id)) {
      openCart();
      return;
    }
    const group =
      product.group_id != null
        ? (catalog.groups.get(product.group_id) ?? [])
        : [];
    if (group.length > 1) {
      setOptionsGroup(group);

      return;
    }
    addToCart(product);
  }

  function removeFromCart(id: number) {
    const name = cart.find((item) => item.id === id)?.name;
    setCartIds((ids) => ids.filter((itemId) => itemId !== id));
    if (name) notify(`Из корзины удалено — ${name}`);
  }

  useEffect(() => {
    if (!cartOpen) return;
    setApplied(null);
    setPromoError("");
    setCheckoutError("");
    // При изменении состава корзины применённый промокод пересчитывается выше.
  }, [cartOpen]);

  async function applyPromo(silent = false): Promise<AppliedPromo | null> {
    const code = promoInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,16}$/.test(code)) {
      if (!silent) setPromoError("Введи от 2 до 16 латинских букв или цифр.");
      return null;
    }
    if (!cart.length) {
      if (!silent) setPromoError("Добавь товары в корзину.");
      return null;
    }
    setPromoBusy(true);
    if (!silent) setPromoError("");
    try {
      const result = await apiSend<PromoResult>("/api/shop/promocode", "POST", {
        items: cart.map((item) => ({
          product_id: item.id,
          expected_price: item.price,
        })),
        promocode: code,
      });
      const value = { ...result, code };
      setApplied(value);
      setPromoInput(code);
      setPromoError("");
      return value;
    } catch (promoFailure) {
      setApplied(null);
      setPromoError(apiErrorMessage(promoFailure));
      if (
        promoFailure instanceof ApiError &&
        (promoFailure.status === 404 || promoFailure.status === 409)
      ) {
        load();
      }
      return null;
    } finally {
      setPromoBusy(false);
    }
  }

  async function checkout() {
    if (paying) return;
    setCheckoutError("");
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    if (!/^[a-zA-Z0-9_]{1,32}$/.test(trimmedUsername)) {
      setCheckoutError(
        "Ник — от 1 до 32 латинских букв, цифр или подчёркиваний.",
      );
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      setCheckoutError("Укажи корректную почту.");
      return;
    }
    if (promoInput.trim() && !applied) {
      const result = await applyPromo();
      if (!result) return;
    }
    setPaying(true);
    try {
      const result = await apiSend<{ url: string }>(
        "/api/shop/checkout",
        "POST",
        {
          items: cart.map((item) => ({
            product_id: item.id,
            expected_price: item.price,
          })),
          ...(applied ? { promocode: applied.code } : {}),
          expected_total: applied ? applied.total : totals.total,
          username: trimmedUsername,
          email: trimmedEmail,
        },
      );
      window.location.assign(result.url);
    } catch (checkoutFailure) {
      setApplied(null);
      setCheckoutError(apiErrorMessage(checkoutFailure));
      if (
        checkoutFailure instanceof ApiError &&
        (checkoutFailure.status === 404 || checkoutFailure.status === 409)
      ) {
        load();
      }
    } finally {
      setPaying(false);
    }
  }

  const total = applied ? applied.total : totals.total;
  const summarySections =
    effectiveCategory === "all"
      ? sections
      : sections.filter((section) => section.id === effectiveCategory);
  const visibleBundles =
    effectiveCategory === "all"
      ? catalog.bundles
      : catalog.bundles.filter(
          (bundle) => bundle.product.category_id === effectiveCategory,
        );
  const filters = categories;

  return (
    <div id="catalog" className="shopCatalog">
      {notice && (
        <p className="shopNotice" role="status">
          {notice}
        </p>
      )}

      <header className="marketScene">
        <h1>
          Магазин <span>Lumona</span>
        </h1>
        <p>Крылья, питомцы и другие детали твоего образа</p>
        {offers.length > 0 && (
          <div className="shopOffers" aria-label="Акции">
            {offers.map((offer) => (
              <div className="shopOffer" key={offer.name}>
                <strong>
                  {offer.minimum !== offer.discount ? "до " : ""}−
                  {offer.discount}%
                </strong>
                <div>
                  <small>
                    {offer.count === products?.length
                      ? "На весь магазин"
                      : "На выбранные товары"}
                  </small>
                  <span>{offer.name}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </header>
      <div className="shopToolbar">
        <h2>Каталог</h2>
        {!loading &&
          products &&
          catalog.singles.length > 0 &&
          catalog.bundles.length > 0 && (
            <div className="shopMode">
              <button
                type="button"
                aria-pressed={mode === "singles"}
                onClick={() => {
                  setMode("singles");
                  setBreakdownId(null);
                }}
              >
                <Box size={17} /> Предметы
              </button>
              <button
                type="button"
                aria-pressed={mode === "bundles"}
                onClick={() => {
                  setMode("bundles");
                  setBreakdownId(null);
                }}
              >
                <Boxes size={17} /> Наборы
              </button>
            </div>
          )}
      </div>
      <button
        type="button"
        className="shopCartButton"
        aria-label={`Корзина: ${cart.length}`}
        onClick={openCart}
      >
        <img src="/images/artwork/shop-bag.webp" alt="" />
        <span>
          Корзина{cart.length > 0 && <small>{formatPrice(totals.total)}</small>}
        </span>
        {cart.length > 0 && (
          <motion.b
            key={cart.length}
            initial={reduce ? false : { scale: 0.65 }}
            animate={{ scale: 1 }}
          >
            {cart.length}
          </motion.b>
        )}
      </button>

      {loading && !products && <PageSkeleton view="shop" />}

      {error && !products && (
        <div className="shopError" role="alert">
          <p>Не удалось загрузить товары.</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setLoading(true);
              load();
            }}
          >
            Попробовать снова
          </Button>
        </div>
      )}

      {products && !products.length && <p>Пока нет товаров в продаже.</p>}

      {products && products.length > 0 && (
        <>
          <div className="marketLayout">
            <aside className="marketRail">
              <h3>Категории</h3>
              {filters.length > 0 && (
                <div
                  className="shopFilters"
                  role="group"
                  aria-label="Категории"
                >
                  <button
                    type="button"
                    aria-pressed={effectiveCategory === "all"}
                    onClick={() => setCategory("all")}
                  >
                    <img alt="" src="/images/artwork/shop-sponsor.webp" />
                    Все товары
                  </button>
                  {filters.map((item) => (
                    <button
                      type="button"
                      key={String(item.id)}
                      aria-pressed={effectiveCategory === item.id}
                      onClick={() => setCategory(item.id)}
                    >
                      <img
                        alt=""
                        src={`/images/artwork/shop-${categoryArt(item.label)}.webp`}
                      />
                      {item.label}
                      <small>{item.items.length}</small>
                    </button>
                  ))}
                </div>
              )}

              <p>Для отображения косметики в игре нужен мод Lumona.</p>
            </aside>
            <div className="marketItems">
              {mode === "singles" && selectedBundle && (
                <div className="shopBreakdown">
                  <h3>{selectedBundle.product.name} по отдельности</h3>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setBreakdownId(null)}
                  >
                    Все товары
                  </Button>
                </div>
              )}

              {mode === "singles" ? (
                summarySections.map((section) => (
                  <section className="shopSection" key={String(section.id)}>
                    <div className="shopSectionHead">
                      <h3>{section.label}</h3>
                      <small>{section.items.length}</small>
                    </div>
                    <div className="shopGrid">
                      {section.items.map((product) => {
                        const inCart = cart.some(
                          (item) => item.id === product.id,
                        );
                        const grouped =
                          product.group_id != null &&
                          (catalog.groups.get(product.group_id)?.length ?? 0) >
                            1;
                        return (
                          <article
                            className={`shopCard${inCart ? " picked" : ""}`}
                            key={product.id}
                          >
                            <ProductPreview product={product} />
                            <div className="shopCardBody">
                              <h4>{product.name}</h4>
                              {product.description && (
                                <p>{product.description}</p>
                              )}
                              <ProductAction
                                product={product}
                                inCart={inCart}
                                grouped={grouped}
                                onSelect={showProduct}
                              />
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))
              ) : (
                <div className="shopGrid shopBundleGrid">
                  {visibleBundles.map((bundle) => {
                    const product = bundle.product;
                    const inCart = cart.some((item) => item.id === product.id);
                    return (
                      <article
                        className={`shopCard shopBundleCard${inCart ? " picked" : ""}`}
                        key={product.id}
                      >
                        <BundlePreview bundle={bundle} />
                        <div className="shopCardBody">
                          <h4>{product.name}</h4>
                          <p>{product.description}</p>
                          {bundle.complete && bundle.savings > 0 && (
                            <small className="shopBundleSave">
                              На {formatPrice(bundle.savings)} дешевле, чем по
                              отдельности
                            </small>
                          )}
                          <button
                            type="button"
                            className="shopBundleLink"
                            onClick={() => {
                              setMode("singles");
                              setBreakdownId(
                                bundle.complete ? product.id : null,
                              );
                              setCategory("all");
                            }}
                          >
                            {bundle.complete
                              ? "По отдельности"
                              : "Доступны отдельно"}
                            <ChevronRight size={15} />
                          </button>
                          <ProductAction
                            product={product}
                            inCart={inCart}
                            onSelect={showProduct}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <Modal
        variant="cart"
        open={cartOpen}
        label="Корзина"
        onClose={() => setCartOpen(false)}
      >
        <div className="shopDialogHead">
          <img src="/images/artwork/shop-bag.webp" alt="" />
          <h2>Корзина</h2>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={() => setCartOpen(false)}
          >
            <X />
          </button>
        </div>
        {!cart.length ? (
          <div className="shopEmpty">
            <img src="/images/artwork/shop-hero.webp" alt="" />
            <h3>Здесь пока пусто</h3>
            <p>Выбери предмет или набор для своего персонажа.</p>
            <Button variant="secondary" onClick={() => setCartOpen(false)}>
              К покупкам
            </Button>
          </div>
        ) : (
          <div className="shopDialogBody">
            <div className="shopCartList">
              <h3>
                Твои предметы{" "}
                <small>
                  {cart.length} / {CART_LIMIT}
                </small>
              </h3>
              <AnimatePresence initial={false}>
                {cart.map((item) => (
                  <motion.div
                    layout={reduce ? false : "position"}
                    exit={{ opacity: 0, x: reduce ? 0 : -14 }}
                    transition={{ duration: reduce ? 0 : 0.22 }}
                    className="shopCartItem"
                    key={item.id}
                  >
                    {item.image ? (
                      <img src={item.image} alt="" />
                    ) : (
                      <img src="/images/lantern.png" alt="" />
                    )}
                    <div>
                      <strong>{item.name}</strong>
                      <small>{formatPrice(item.price)}</small>
                    </div>
                    <button
                      type="button"
                      aria-label={`Удалить ${item.name}`}
                      onClick={() => removeFromCart(item.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              <button
                type="button"
                className="shopContinue"
                onClick={() => setCartOpen(false)}
              >
                <Plus size={16} /> Добавить ещё
              </button>
            </div>
            <div className="shopCheckout">
              <h3>
                <CreditCard size={21} /> Оформление
              </h3>
              <label>
                Ник в Minecraft
                <input
                  value={username}
                  maxLength={32}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </label>
              <label>
                Электронная почта
                <input
                  type="email"
                  value={email}
                  maxLength={128}
                  autoComplete="email"
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <div className="shopPromo">
                <label>
                  Промокод
                  <input
                    value={promoInput}
                    maxLength={16}
                    disabled={promoBusy || Boolean(applied)}
                    onChange={(event) => {
                      const value = event.target.value;
                      setPromoInput(value);
                      if (
                        !applied ||
                        value.trim().toUpperCase() !== applied.code
                      ) {
                        setApplied(null);
                      }
                      setPromoError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void applyPromo();
                      }
                    }}
                  />
                </label>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={promoBusy || (!applied && !promoInput.trim())}
                  loading={promoBusy}
                  onClick={() => {
                    if (applied) {
                      setApplied(null);
                      setPromoInput("");
                      setPromoError("");
                    } else {
                      void applyPromo();
                    }
                  }}
                >
                  {applied ? "Убрать" : "Применить"}
                </Button>
              </div>
              {promoError && (
                <p className="shopPromoError" role="alert">
                  {promoError}
                </p>
              )}
              {applied && (
                <p className="shopPromoOk">
                  <Check size={15} /> Промокод {applied.code} применён · −
                  {applied.percent}%
                  {applied.count < cart.length
                    ? ` (${applied.count} из ${cart.length})`
                    : ""}
                </p>
              )}

              <dl className="shopSummary">
                <div>
                  <dt>Без скидок</dt>
                  <dd>{formatPrice(totals.base)}</dd>
                </div>
                {totals.savings > 0 && (
                  <div>
                    <dt>Скидка</dt>
                    <dd>−{formatPrice(totals.savings)}</dd>
                  </div>
                )}
                {applied && (
                  <div>
                    <dt>Промокод</dt>
                    <dd>−{formatPrice(applied.savings)}</dd>
                  </div>
                )}
                <div className="shopTotal">
                  <dt>{applied?.combined ? "Предварительно" : "Итого"}</dt>
                  <dd>{formatPrice(total)}</dd>
                </div>
              </dl>
              {applied?.combined && (
                <p className="shopCartHint">
                  Промокод рассчитан от цены по акции. Окончательную сумму
                  подтвердит EasyDonate.
                </p>
              )}
              {checkoutError && (
                <p className="shopPromoError" role="alert">
                  {checkoutError}
                </p>
              )}
              <Button
                fullWidth
                startIcon={<CreditCard size={18} />}
                disabled={
                  paying || promoBusy || Boolean(promoInput.trim() && !applied)
                }
                loading={paying}
                onClick={() => void checkout()}
              >
                {paying ? "Создаём заказ…" : "Перейти к оплате"}
              </Button>
              <small className="shopCheckoutNote">
                Ник и почта передаются в EasyDonate для создания платежа.
              </small>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        variant="options"
        open={!!optionsGroup}
        label="Варианты товара"
        onClose={() => setOptionsGroup(null)}
      >
        <div className="shopDialogHead">
          <img src="/images/artwork/shop-hero.webp" alt="" />
          <h2>Выбери вариант</h2>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={() => setOptionsGroup(null)}
          >
            <X />
          </button>
        </div>
        <div className="shopOptions">
          {(optionsGroup ?? []).map((option) => {
            const inCart = cart.some((item) => item.id === option.id);
            return (
              <div className="shopOption" key={option.id}>
                {option.image ? (
                  <img src={option.image} alt="" />
                ) : (
                  <img src="/images/lantern.png" alt="" />
                )}
                <div>
                  <strong>{option.name}</strong>
                  <small>{formatPrice(option.price)}</small>
                </div>
                <Button
                  size="sm"
                  variant={inCart ? "secondary" : "primary"}
                  startIcon={
                    inCart ? <ChevronRight size={15} /> : <Plus size={15} />
                  }
                  onClick={() => addToCart(option)}
                >
                  {inCart ? "В корзине" : "Добавить"}
                </Button>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
