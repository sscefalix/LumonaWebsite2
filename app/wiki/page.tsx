import type { Metadata } from "next";
import { Header } from "../components/sections/Header";
import { skinUrlForPlayer } from "../lib/format";
import type { WikiSummary } from "../lib/types";
import { getCurrentAuthUser } from "../../server/modules/auth/current-user";
import { getContentService } from "../../server/http/endpoints/content.endpoints";
import { WikiIndex } from "./WikiIndex";
import "./wiki.css";

export const metadata: Metadata = {
  title: "Вики — Lumona SMP",
  description: "Статьи и руководства по миру Lumona SMP.",
};

export const dynamic = "force-dynamic";

export default async function WikiPage() {
  const user = await getCurrentAuthUser();
  const skin = user?.minecraft
    ? skinUrlForPlayer(user.minecraft.player)
    : undefined;
  let articles: WikiSummary[] = [];
  let failed = false;
  try {
    articles = await getContentService().listWiki();
  } catch {
    failed = true;
  }
  return (
    <>
      <Header skin={skin} />
      <main className="wikiPage">
        <div className="pageHeading">
          <small>База знаний</small>
          <h1>Вики Lumona</h1>
          <p>Руководства для новичков и полезные заметки о жизни на сервере.</p>
        </div>
        <WikiIndex articles={articles} failed={failed} />
      </main>
    </>
  );
}
