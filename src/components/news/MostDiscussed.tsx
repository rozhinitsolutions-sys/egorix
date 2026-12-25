import { getTranslations } from "next-intl/server";
import { daysAgoIso } from "@/lib/news/format";
import { getStore } from "@/lib/news/store";
import NewsLink from "./NewsLink";
import { WidgetBox } from "./WidgetBox";

export default async function MostDiscussed({ locale, contentLocale }: { locale: string; contentLocale: string }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const store = getStore();
  const top = await store.mostDiscussed(daysAgoIso(3), 10);
  const articles = await store.getArticlesByIds(top.map((x) => x.articleId));
  const rows = top.flatMap(({ articleId, count }) => {
    const article = articles.find((a) => a.id === articleId);
    return article?.status === "published" && article.locale === contentLocale ? [{ article, count }] : [];
  });
  if (rows.length === 0) return null;
  return (
    <WidgetBox title={t("mostDiscussed")}>
      <ol className="space-y-3">
        {rows.slice(0, 5).map(({ article, count }, i) => (
          <li key={article.id} className="flex gap-3">
            <span className="text-lg font-bold tabular-nums text-red-800">{i + 1}</span>
            <NewsLink href={`/news/${article.slug}`} className="text-sm leading-snug text-stone-800 hover:text-red-900">
              {article.title}
              <span className="ml-2 text-xs text-stone-500">{t("commentsCount", { count })}</span>
            </NewsLink>
          </li>
        ))}
      </ol>
    </WidgetBox>
  );
}
