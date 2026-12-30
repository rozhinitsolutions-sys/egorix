import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { contentLocaleFor, newsConfig } from "@/lib/news/config";
import { getStore } from "@/lib/news/store";
import { isTech } from "@/lib/news/topics";
import { isBrief, type Article, type CategoryId } from "@/lib/news/types";
import ArticleCard from "./ArticleCard";
import BannerPlace from "./BannerPlace";
import NewsLink from "./NewsLink";
import Sidebar from "./Sidebar";
import StoryGrid from "./StoryGrid";
import TopicLinks from "./TopicLinks";
import UsefulStrip from "./UsefulStrip";
import VideoStrip from "./VideoStrip";
import { WidgetBox } from "./WidgetBox";

const PAGE_SIZE = 18;
/** The advertising place in the list comes after this many cards. */
const CARDS_BEFORE_BANNER = 6;
/** Stories in the list of the latest beside the main one. */
const LATEST = 7;
/** A story older than this, counted from the newest one, no longer opens the page. */
const HERO_MAX_AGE_MS = 36 * 3_600_000;

/** Picks the top story: the most important of the freshest. */
function pickHero(articles: Article[]): Article | undefined {
  const newest = Date.parse(articles[0]?.publishedAt ?? "");
  const fresh = articles.filter((a) => newest - Date.parse(a.publishedAt) <= HERO_MAX_AGE_MS);
  return fresh.sort((a, b) => b.importance - a.importance || b.publishedAt.localeCompare(a.publishedAt))[0];
}

export default async function Feed({ locale, category, page }: { locale: string; category?: CategoryId; page: number }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const contentLocale = contentLocaleFor(locale);
  const store = getStore();
  const rows = await store.listArticles({ locale: contentLocale, category, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE });
  const hasMore = rows.length > PAGE_SIZE;
  const articles = rows.slice(0, PAGE_SIZE);
  if (page > 1 && articles.length === 0) notFound();
  const front = page === 1 && !category;
  // The front page is about technology; the rest of the news stands below as a plain list.
  const field = front ? articles.filter(isTech) : articles;
  const main = field.length > 0 ? field : articles;
  const hero = page === 1 ? pickHero(main) : undefined;
  const others = main.filter((a) => a.id !== hero?.id);
  const briefs = others.filter(isBrief);
  const full = others.filter((a) => !isBrief(a));
  const tech = front ? full.slice(0, CARDS_BEFORE_BANNER) : [];
  const rest = full.filter((a) => !tech.includes(a));
  const outside = articles.filter((a) => !main.includes(a));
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

        {front && <TopicLinks locale={locale} my />}

        {tech.length > 0 && (
          <section>
            <h2 className="mb-5 border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("innovation")}</h2>
            <StoryGrid articles={tech} locale={locale} counts={counts} />
          </section>
        )}

        {front && (
          <>
            <UsefulStrip locale={locale} />
            <VideoStrip locale={locale} />
          </>
        )}

        {rest.length > 0 && (
          <section>
            <h2 className="mb-5 border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("latest")}</h2>
            <StoryGrid articles={rest.slice(0, CARDS_BEFORE_BANNER)} locale={locale} counts={counts} />
            <div className="my-7 empty:my-3.5">
              <BannerPlace slot="feed" locale={locale} />
            </div>
            <StoryGrid articles={rest.slice(CARDS_BEFORE_BANNER)} locale={locale} counts={counts} />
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

        {outside.length > 0 && (
          <section>
            <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("more")}</h2>
            <div className="grid divide-y divide-stone-200 sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
              {outside.map((a) => (
                <ArticleCard key={a.id} article={a} locale={locale} variant="compact" />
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
      <Sidebar locale={locale} contentLocale={contentLocale}>
        {front && articles.length > 0 && (
          <WidgetBox title={t("latest")}>
            <div className="-mt-3 divide-y divide-stone-200">
              {articles.slice(0, LATEST).map((a) => (
                <ArticleCard key={a.id} article={a} locale={locale} variant="compact" />
              ))}
            </div>
          </WidgetBox>
        )}
      </Sidebar>
    </div>
  );
}
