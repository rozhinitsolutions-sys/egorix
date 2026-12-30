import type { Article } from "@/lib/news/types";
import ArticleCard from "./ArticleCard";

/** Stories in two columns; the odd one at the end takes the full width, so there are no holes. */
export default function StoryGrid({ articles, locale, counts }: { articles: Article[]; locale: string; counts: Record<string, number> }) {
  const odd = articles.length % 2 === 1 ? articles.length - 1 : -1;
  return (
    <div className="grid gap-x-8 gap-y-9 sm:grid-cols-2">
      {articles.map((article, i) => (
        <div key={article.id} className={i === odd ? "sm:col-span-2" : undefined}>
          <ArticleCard article={article} locale={locale} comments={counts[article.id]} variant={i === odd ? "wide" : "card"} />
        </div>
      ))}
    </div>
  );
}
