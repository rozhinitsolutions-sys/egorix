import { getTranslations } from "next-intl/server";
import { MessageCircle } from "lucide-react";
import { formatDateTime } from "@/lib/news/format";
import { readingMinutes } from "@/lib/news/topics";
import type { Article } from "@/lib/news/types";
import CardCover from "./CardCover";
import NewsLink from "./NewsLink";
import TimeAgo from "./TimeAgo";

type Props = {
  article: Article;
  locale: string;
  comments?: number;
  variant?: "hero" | "card" | "compact" | "brief" | "wide";
};

export default async function ArticleCard({ article, locale, comments = 0, variant = "card" }: Props) {
  const t = await getTranslations({ locale, namespace: "News" });
  const href = `/news/${article.slug}`;
  const category = t(`categories.${article.category}`);
  const time = <TimeAgo iso={article.publishedAt} date={formatDateTime(article.publishedAt, locale)} locale={locale} />;
  const meta = (
    <div className="flex items-center gap-3 text-xs text-stone-500">
      <span className="font-medium text-red-800">{category}</span>
      {time}
      <span>{t("readingTime", { minutes: readingMinutes(article) })}</span>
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
      <NewsLink href={href} className="group block py-3">
        <div className="mb-1 text-xs text-stone-500">{time}</div>
        <h3 className="font-serif text-base font-semibold leading-snug text-stone-900 group-hover:underline">
          {article.title}
        </h3>
      </NewsLink>
    );
  }

  if (variant === "brief") {
    return (
      <NewsLink href={href} className="group block space-y-1 py-4">
        <h3 className="font-serif text-lg font-semibold leading-snug text-stone-950 group-hover:underline">{article.title}</h3>
        <p className="text-[15px] leading-relaxed text-stone-600">{article.lead}</p>
        {meta}
      </NewsLink>
    );
  }

  if (variant === "wide") {
    return (
      <NewsLink href={href} className={"group grid gap-x-8 gap-y-3 sm:grid-cols-2"}>
        <CardCover article={article} />
        <div className="space-y-3">
          <h3 className="font-serif text-xl font-bold leading-snug text-stone-950 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 md:text-2xl">
            {article.title}
          </h3>
          <p className="text-[15px] leading-relaxed text-stone-600">{article.lead}</p>
          {meta}
        </div>
      </NewsLink>
    );
  }

  if (variant === "hero") {
    return (
      <NewsLink href={href} className={"group grid gap-6 md:grid-cols-[1.4fr_1fr]"}>
        <CardCover article={article} first className="md:aspect-auto md:h-full md:min-h-80" />
        <div className="space-y-3">
          <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-stone-950 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 md:text-4xl">
            {article.title}
          </h2>
          <p className="text-lg leading-relaxed text-stone-700">{article.lead}</p>
          {meta}
        </div>
      </NewsLink>
    );
  }

  return (
    <NewsLink href={href} className="group flex flex-col gap-3">
      <CardCover article={article} />
      <h3 className="font-serif text-xl font-bold leading-snug text-stone-950 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
        {article.title}
      </h3>
      <p className="line-clamp-3 text-[15px] leading-relaxed text-stone-600">{article.lead}</p>
      {meta}
    </NewsLink>
  );
}
