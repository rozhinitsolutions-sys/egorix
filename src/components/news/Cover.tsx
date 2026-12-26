import type { Article } from "@/lib/news/types";
import { cn } from "@/lib/utils";

/** The article picture; `first` is the one readers see at once, so it loads before the rest. An article without one is set as text only, as in print. */
export default function Cover({ article, className, first = false }: { article: Pick<Article, "imageUrl">; className?: string; first?: boolean }) {
  if (!article.imageUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={article.imageUrl}
      alt=""
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : undefined}
      referrerPolicy="no-referrer"
      className={cn("aspect-[16/9] w-full bg-stone-100 object-cover", className)}
    />
  );
}
