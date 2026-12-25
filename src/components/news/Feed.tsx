import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { contentLocaleFor, newsConfig } from "@/lib/news/config";
import { getStore } from "@/lib/news/store";
import { BRIEF_IMPORTANCE, type Article, type CategoryId } from "@/lib/news/types";
import { Fragment } from "react";
import ArticleCard from "./ArticleCard";
import BannerPlace from "./BannerPlace";
import NewsLink from "./NewsLink";
import Sidebar from "./Sidebar";
import VideoStrip from "./VideoStrip";

const PAGE_SIZE = 18;
/** The advertising place in the list comes after this many cards. */
const CARDS_BEFORE_BANNER = 6;

/** Picks the top story: the most important of the freshest articles. */
function pickHero(articles: Article[]): Article | undefined {
  const fresh = articles.slice(0, 12);
  return [...fresh].sort((a, b) => b.importance - a.importance || b.publishedAt.localeCompare(a.publishedAt))[0];
}

export default async function Feed({ locale, category, page }: { locale: string; category?: CategoryId; page: number }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const contentLocale = contentLocaleFor(locale);
  const store = getStore();
  const rows = await store.listArticles({ locale: contentLocale, category, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE });
  const hasMore = rows.length > PAGE_SIZE;
  const articles = rows.slice(0, PAGE_SIZE);
  if (page > 1 && articles.length === 0) notFound();
  const hero = page === 1 ? pickHero(articles) : undefined;
  const others = articles.filter((a) => a.id !== hero?.id);
  const isBrief = (a: Article) => a.aiGenerated && a.importance <= BRIEF_IMPORTANCE;
  const briefs = others.filter(isBrief);
  const rest = others.filter((a) => !isBrief(a));
  const counts = await store.commentCounts(articles.map((a) => a.id));
  const base = category ? `/news/category/${category}` : "/news";

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <main className="min-w-0 space-y-10">
        {contentLocale !== locale && (
          <p className="rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">
            {t("contentLanguageNote")}
          </p>
        )}
        {category ? (
          <h1 className="text-3xl font-serif font-bold tracking-tight text-stone-950 md:text-4xl">{t(`categories.${category}`)}</h1>
        ) : (
          <h1 className="sr-only">{`${newsConfig.siteName} — ${t("tagline")}`}</h1>
        )}

        {articles.length === 0 && (
          <div className="rounded-sm border border-dashed border-stone-300 p-10 text-center">
            <p className="text-xl font-semibold text-stone-950">{t("empty")}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">{t("emptyHint")}</p>
          </div>
        )}

        {hero && (
          <section aria-label={t("mainStory")}>
            <ArticleCard article={hero} locale={locale} comments={counts[hero.id]} variant="hero" />
          </section>
        )}

        {page === 1 && !category && <VideoStrip locale={locale} />}

        {rest.length > 0 && (
          <section>
            <h2 className="mb-5 border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("latest")}</h2>
            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {rest.map((a, i) => (
                <Fragment key={a.id}>
                  <ArticleCard article={a} locale={locale} comments={counts[a.id]} />
                  {i === Math.min(CARDS_BEFORE_BANNER, rest.length) - 1 && (
                    <div className="empty:hidden sm:col-span-2">
                      <BannerPlace slot="feed" locale={locale} />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
          </section>
        )}

        {briefs.length > 0 && (
          <section>
            <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("briefs")}</h2>
            <div className="divide-y divide-stone-200">
              {briefs.map((a) => (
                <ArticleCard key={a.id} article={a} locale={locale} variant="brief" />
              ))}
            </div>
          </section>
        )}

        {(page > 1 || hasMore) && (
          <nav className="flex items-center justify-between border-t border-stone-200 pt-6 text-sm">
            {page > 1 ? (
              <NewsLink href={page === 2 ? base : `${base}/page/${page - 1}`} className="text-red-800 hover:text-red-900">
                {t("newer")}
              </NewsLink>
            ) : (
              <span />
            )}
            <span className="text-stone-500">{t("page", { page })}</span>
            {hasMore ? (
              <NewsLink href={`${base}/page/${page + 1}`} className="text-red-800 hover:text-red-900">
                {t("older")}
              </NewsLink>
            ) : (
              <span />
            )}
          </nav>
        )}
      </main>
      <Sidebar locale={locale} contentLocale={contentLocale} />
    </div>
  );
}
