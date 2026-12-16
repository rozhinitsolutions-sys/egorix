import { getTranslations } from "next-intl/server";
import { MessageCircle } from "lucide-react";
import { Link } from "@/i18n/routing";
import { timeAgo } from "@/lib/news/format";
import type { Article } from "@/lib/news/types";
import { cn } from "@/lib/utils";
import Cover from "./Cover";

type Props = {
  article: Article;
  locale: string;
  comments?: number;
  variant?: "hero" | "card" | "compact";
};

export default async function ArticleCard({ article, locale, comments = 0, variant = "card" }: Props) {
  const t = await getTranslations({ locale, namespace: "News" });
  const href = `/news/${article.slug}`;
  const category = t(`categories.${article.category}`);
  const meta = (
    <div className="flex items-center gap-3 text-xs text-neutral-500">
      <span className="font-medium text-cyan-400/90">{category}</span>
      <time dateTime={article.publishedAt}>{timeAgo(article.publishedAt, locale)}</time>
      {comments > 0 && (
        <span className="inline-flex items-center gap-1">
          <MessageCircle className="h-3.5 w-3.5" aria-hidden />
          {comments}
        </span>
      )}
    </div>
  );

  if (variant === "compact") {
    return (
      <Link href={href} className="group block py-3">
        <div className="mb-1 text-xs text-neutral-500">
          <time dateTime={article.publishedAt}>{timeAgo(article.publishedAt, locale)}</time>
        </div>
        <h3 className="text-[15px] font-semibold leading-snug text-neutral-100 transition-colors group-hover:text-cyan-300">
          {article.title}
        </h3>
      </Link>
    );
  }

  if (variant === "hero") {
    return (
      <Link
        href={href}
        className="group grid gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-cyan-400/40 md:grid-cols-[1.2fr_1fr] md:p-6"
      >
        <Cover article={article} categoryLabel={category} size="lg" />
        <div className="flex flex-col justify-center gap-4">
          {meta}
          <h2 className="text-2xl font-bold leading-tight tracking-tight text-white transition-colors group-hover:text-cyan-300 md:text-3xl">
            {article.title}
          </h2>
          <p className="text-base leading-relaxed text-neutral-300">{article.lead}</p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-cyan-400/40",
      )}
    >
      <Cover article={article} categoryLabel={category} size="sm" />
      {meta}
      <h3 className="text-lg font-semibold leading-snug text-white transition-colors group-hover:text-cyan-300">{article.title}</h3>
      <p className="line-clamp-3 text-sm leading-relaxed text-neutral-400">{article.lead}</p>
    </Link>
  );
}
