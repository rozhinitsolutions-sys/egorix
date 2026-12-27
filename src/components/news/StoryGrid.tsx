import { arrange } from "@/lib/news/arrange";
import type { Article } from "@/lib/news/types";
import ArticleCard from "./ArticleCard";

/** Stories in two columns without holes: those with a picture stand beside each other, and so do those without. */
export default function StoryGrid({ articles, locale, counts }: { articles: Article[]; locale: string; counts: Record<string, number> }) {
  return (
    <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
      {arrange(articles).map(({ article, wide }) => (
        <div key={article.id} className={wide ? "sm:col-span-2" : undefined}>
          <ArticleCard article={article} locale={locale} comments={counts[article.id]} variant={wide ? "wide" : "card"} />
        </div>
      ))}
    </div>
  );
}
