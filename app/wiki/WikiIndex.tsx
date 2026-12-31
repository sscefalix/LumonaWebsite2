"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "../components/ui/Select";
import { Search, BookOpen, ArrowUpRight } from "lucide-react";
import type { WikiSummary } from "../lib/types";

const COVERS: Record<string, string> = {
  "kak-vstupit": "/images/artwork/join-application.webp",
  "pervye-shagi": "/images/artwork/first-home.webp",
};
const landscapes = [
  "shared-world",
  "map-news",
  "first-home",
  "join-application",
];
function cover(id: string) {
  const index =
    Array.from(id).reduce((sum, c) => sum + c.charCodeAt(0), 0) %
    landscapes.length;
  return COVERS[id] ?? `/images/artwork/${landscapes[index]}.webp`;
}

export function WikiIndex({
  articles,
  failed,
}: {
  articles: WikiSummary[];
  failed: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const categories = useMemo(
    () =>
      Array.from(new Set(articles.map((article) => article.category))).sort(
        (a, b) => a.localeCompare(b, "ru"),
      ),
    [articles],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ru");
    return articles.filter((article) => {
      if (category !== "all" && article.category !== category) return false;
      if (!needle) return true;
      return [article.title, article.summary, article.category].some((field) =>
        field.toLocaleLowerCase("ru").includes(needle),
      );
    });
  }, [articles, category, query]);

  if (failed) {
    return (
      <p role="alert">Статьи не удалось загрузить. Обнови страницу позже.</p>
    );
  }

  return (
    <div className="wikiDirectory">
      <div className="wikiFilters">
        <label className="wikiSearch">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="Поиск по статьям"
            aria-label="Поиск по статьям"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <Select
          variant="pill"
          label="Категория"
          icon={<BookOpen aria-hidden />}
          value={category}
          onChange={setCategory}
          options={[
            { value: "all", label: "Все категории" },
            ...categories.map((item) => ({ value: item, label: item })),
          ]}
        />
      </div>

      {!articles.length && <p>Статьи пока не опубликованы.</p>}
      {articles.length > 0 && !visible.length && (
        <p>
          Ничего не нашлось.{" "}
          <button
            onClick={() => {
              setCategory("all");
              setQuery("");
            }}
          >
            Сбросить фильтры
          </button>
        </p>
      )}

      <div className="wikiGrid">
        {visible.map((article) => (
          <Link
            className="wikiCard"
            key={article.id}
            href={`/wiki/${encodeURIComponent(article.id)}`}
          >
            <div
              className="wikiCardCover"
              style={{
                backgroundImage: `url(${cover(article.id)})`,
              }}
            >
              <span>{article.category}</span>
            </div>
            <div className="wikiCardBody">
              <h2>{article.title}</h2>
              <p>{article.summary}</p>
              <span>
                Читать статью <ArrowUpRight size={18} aria-hidden />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
