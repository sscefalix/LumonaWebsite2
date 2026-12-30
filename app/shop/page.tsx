import type { Metadata } from "next";
import { Header } from "../components/sections/Header";
import { skinUrlForPlayer } from "../lib/format";
import { getCurrentAuthUser } from "../../server/modules/auth/current-user";
import { ShopCatalog } from "./ShopCatalog";
import "./shop.css";

export const metadata: Metadata = {
  title: "Магазин — Lumona SMP",
  description: "Косметика сервера Lumona SMP. Оплата через EasyDonate.",
};

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const user = await getCurrentAuthUser();
  const skin = user?.minecraft
    ? skinUrlForPlayer(user.minecraft.player)
    : undefined;
  const defaultUsername = user?.minecraft?.player ?? "";
  return (
    <>
      <Header skin={skin} />
      <main className="shopPage">
        <section className="shopHero">
          <div>
            <small>Поддержка сервера</small>
            <h1>Магазин Lumona</h1>
            <p>
              Косметика для персонажа: головные уборы, питомцы, крылья и следы.
              Оплата проходит через EasyDonate.
            </p>
            <a href="#catalog" className="shopHeroLink">
              Каталог
            </a>
          </div>
        </section>
        <ShopCatalog defaultUsername={defaultUsername} />
      </main>
    </>
  );
}
