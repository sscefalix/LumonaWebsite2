import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUp, Clock3, List } from "lucide-react";
import { Header } from "../../components/sections/Header";
import { skinUrlForPlayer } from "../../lib/format";
import { getCurrentAuthUser } from "../../../server/modules/auth/current-user";
import { getContentService } from "../../../server/http/endpoints/content.endpoints";
import { isHttpError } from "../../../server/core/http/errors";
import "../wiki.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

async function loadArticle(slug: string) {
  try {
    return await getContentService().getArticle(slug);
  } catch (error) {
    if (isHttpError(error) && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const article = await getContentService().getArticle(slug);
    return {
      title: `${article.title} — Вики Lumona`,
      description: article.summary,
    };
  } catch {
    return { title: "Статья — Вики Lumona", robots: { index: false } };
  }
}

export default async function WikiArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await loadArticle(slug);
  const user = await getCurrentAuthUser();
  const skin = user?.minecraft
    ? skinUrlForPlayer(user.minecraft.player)
    : undefined;
  const headed = article.sections.filter((section) => section.heading);
  const minutes = Math.max(
    1,
    Math.ceil(
      article.sections.reduce(
        (sum, section) => sum + section.text.trim().split(/\s+/).length,
        0,
      ) / 200,
    ),
  );

  return (
    <>
      <Header skin={skin} />
      <main className="wikiArticlePage" id="article-top">
        <Link href="/wiki" className="wikiBack">
          <ArrowLeft size={16} /> Все статьи
        </Link>
        <header className="wikiArticleHero">
          <small>
            {article.category} <Clock3 size={15} /> {minutes} мин чтения
          </small>
          <h1>{article.title}</h1>
          <p>{article.summary}</p>
          <img src="/images/artwork/wiki-hero.webp" alt="" />
        </header>
        <div className="wikiArticleLayout">
          {headed.length > 1 && (
            <nav className="wikiToc" aria-label="В этой статье">
              <strong>
                <List size={19} /> В этой статье
              </strong>
              {article.sections.map((section, index) =>
                section.heading ? (
                  <a key={index} href={`#section-${index}`}>
                    {section.heading}
                  </a>
                ) : null,
              )}
            </nav>
          )}
          <article className="wikiArticleBody">
            {article.sections.map((section, index) => (
              <section key={index} id={`section-${index}`}>
                {section.heading && <h2>{section.heading}</h2>}
                <p>{section.text}</p>
              </section>
            ))}
            <a className="wikiBack" href="#article-top">
              <ArrowUp size={16} />К началу статьи
            </a>
          </article>
        </div>
      </main>
    </>
  );
}
