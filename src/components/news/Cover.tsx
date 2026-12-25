import type { Article } from "@/lib/news/types";
import { cn } from "@/lib/utils";

/**
 * The article picture. An article without one is set as text only, as in print.
 * `priority` is for the picture at the top of a page: it is fetched first.
 */
export default function Cover({ article, priority = false, className }: { article: Pick<Article, "imageUrl">; priority?: boolean; className?: string }) {
  if (!article.imageUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={article.imageUrl}
      alt=""
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      referrerPolicy="no-referrer"
      className={cn("aspect-[16/9] w-full bg-stone-100 object-cover", className)}
    />
  );
}
