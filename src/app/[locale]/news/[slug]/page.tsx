import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ExternalLink, Info, MessageCircle, ShieldCheck } from "lucide-react";
import ArticleCard from "@/components/news/ArticleCard";
import CommentSection from "@/components/news/CommentSection";
import BannerPlace from "@/components/news/BannerPlace";
import Cover from "@/components/news/Cover";
import VideoPlayer from "@/components/news/VideoPlayer";
import ShareButtons from "@/components/news/ShareButtons";
import Sidebar from "@/components/news/Sidebar";
import TopicLinks from "@/components/news/TopicLinks";
import { Link } from "@/i18n/routing";
import { isAdmin } from "@/lib/news/auth";
import { toPublic } from "@/lib/news/comments";
import { newsConfig } from "@/lib/news/config";
import { formatDateTime } from "@/lib/news/format";
import { getStore } from "@/lib/news/store";
import { readingMinutes, relatedTo, topicsOf } from "@/lib/news/topics";
import { AI_IMAGE_CREDIT, IMPACT_PREFIX, photoCredit, type Article } from "@/lib/news/types";
import { cardUrl } from "@/lib/news/share-card";
import { absoluteUrl, articlePath } from "@/lib/news/urls";

export const revalidate = 60;

type Params = Promise<{ locale: string; slug: string }>;

async function load(slug: string): Promise<Article | null> {
  const article = await getStore().getArticleBySlug(decodeURIComponent(slug));
  if (!article) return null;
  // Drafts and hidden articles are visible to the editor only (preview).
  if (article.status !== "published" && !(await isAdmin())) return null;
  return article;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const article = await load(slug);
  if (!article) return {};
  const url = absoluteUrl(articlePath(article.locale, article.slug));
  return {
    title: article.title,
    description: article.lead,
    alternates: { canonical: url },
    ...(article.status === "published" ? {} : { robots: { index: false } }),
    openGraph: {
      type: "article",
      title: article.title,
      description: article.lead,
      url,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      section: article.category,
      tags: article.tags,
      images: [article.imageUrl ?? cardUrl(article.locale, `story/${article.slug}`)],
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.lead },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const article = await load(slug);
  if (!article) notFound();

  const t = await getTranslations({ locale, namespace: "News" });
  const store = getStore();
  const [comments, latest] = await Promise.all([
    store.listComments(article.id, "approved"),
    store.listArticles({ locale: article.locale, limit: 200, excludeIds: [article.id] }),
  ]);
  const related = relatedTo(article, latest, 4);
  const topics = topicsOf(article);
  const url = absoluteUrl(articlePath(article.locale, article.slug));
  const category = t(`categories.${article.category}`);
  const photo = photoCredit(article.imageCredit);

  // Another outlet may have joined the list after a single-source article went out.
  const level = article.verification?.level;
  const verified = level === "single" && article.sources.length > 1 ? null : level;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.lead,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    inLanguage: article.locale,
    articleSection: category,
    keywords: article.tags.join(", "),
    mainEntityOfPage: url,
    image: article.imageUrl ? [article.imageUrl] : undefined,
    author: { "@type": "Organization", name: newsConfig.siteName, url: newsConfig.siteUrl },
    publisher: { "@type": "Organization", name: newsConfig.siteName, url: newsConfig.siteUrl },
    // The machine-readable mark for text written with AI.
    digitalSourceType: article.aiGenerated ? "https://schema.org/TrainedAlgorithmicMediaDigitalSource" : undefined,
    isBasedOn: article.sources.map((s) => s.url),
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="min-w-0 max-w-3xl">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

        {article.status !== "published" && (
          <p className="mb-6 rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">
            Предпросмотр: статус «{article.status}». Читатели эту страницу не видят.
          </p>
        )}

        <nav className="mb-5 flex items-center gap-2 text-sm text-stone-500">
          <Link href="/news" className="hover:text-stone-950">
            {t("home")}
          </Link>
          <span aria-hidden>/</span>
          <Link href={`/news/category/${article.category}`} className="text-red-800 hover:text-red-900">
            {category}
          </Link>
        </nav>

        <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-stone-950 md:text-[2.6rem] md:leading-[1.15]">{article.title}</h1>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-stone-500">
          <time dateTime={article.publishedAt}>{formatDateTime(article.publishedAt, locale)}</time>
          <span>{t("readingTime", { minutes: readingMinutes(article) })}</span>
          <a href="#comments" className="inline-flex items-center gap-1.5 hover:text-stone-950">
            <MessageCircle className="h-4 w-4" aria-hidden />
            {t("commentsCount", { count: comments.length })}
          </a>
        </div>

        {article.imageUrl && (
          <figure className="mt-8">
            <Cover article={article} first />
            {article.imageCredit && (
              <figcaption className="mt-2 text-xs text-stone-500">
                {photo ? (
                  <>
                    {t("archivePhoto")}:{" "}
                    <a href={photo.page} target="_blank" rel="noopener noreferrer" className="underline hover:text-stone-950">
                      {photo.author}
                    </a>
                    , Wikimedia Commons,{" "}
                    {photo.licenseUrl ? (
                      <a href={photo.licenseUrl} target="_blank" rel="license noopener noreferrer" className="underline hover:text-stone-950">
                        {photo.license}
                      </a>
                    ) : (
                      photo.license
                    )}
                  </>
                ) : article.imageCredit === AI_IMAGE_CREDIT ? (
                  t("illustration")
                ) : (
                  `${t("photo")}: ${article.imageCredit}`
                )}
              </figcaption>
            )}
          </figure>
        )}

        <p className="mt-6 font-serif text-xl leading-relaxed text-stone-900">{article.lead}</p>

        {article.video && (
          <div className="mt-8">
            <VideoPlayer video={article.video} />
          </div>
        )}

        {article.body.length > 0 && (
          <div className="mt-6 space-y-5 font-serif text-lg leading-8 text-stone-900">
            {article.body.map((p, i) =>
              p.startsWith("## ") ? (
                <h2 key={i} className="pt-4 text-2xl font-bold text-stone-950">
                  {p.slice(3)}
                </h2>
              ) : p.startsWith(IMPACT_PREFIX) ? (
                <aside key={i} className="border-l-4 border-red-800 bg-stone-100 px-5 py-4 font-sans text-base leading-7">
                  <h2 className="mb-1 font-bold text-stone-950">{t("impact")}</h2>
                  <p>{p.slice(IMPACT_PREFIX.length)}</p>
                </aside>
              ) : (
                <p key={i}>{p}</p>
              ),
            )}
          </div>
        )}

        {article.status === "published" && (
          <div className="mt-10 empty:hidden">
            <BannerPlace slot="article" locale={locale} />
          </div>
        )}

        {!article.aiGenerated && article.sources[0] && (
          <div className="mt-8 rounded-sm border border-stone-200 bg-white p-5">
            <p className="text-sm text-stone-600">{t("digestNote")}</p>
            <a
              href={article.sources[0].url}
              target="_blank"
              rel="noopener"
              className="mt-3 inline-flex items-center gap-2 rounded-sm bg-stone-900 px-5 py-2 text-sm font-semibold text-white hover:bg-stone-700"
            >
              {t("readAtSource")}: {article.sources[0].name}
              <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </div>
        )}

        <section className="mt-10 border-t-2 border-stone-900 pt-3">
          <h2 className="mb-3 text-sm font-bold text-stone-950">{t("sources")}</h2>
          {verified && (
            <p className="mb-3 flex items-start gap-2 text-sm text-stone-700">
              {verified === "single" ? (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden />
              ) : (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
              )}
              {t(`verification.${verified}`, { count: article.verification?.independentSources ?? 1 })}
            </p>
          )}
          <ul className="space-y-2">
            {article.sources.map((s) => (
              <li key={s.url} className="text-sm">
                <a href={s.url} target="_blank" rel="noopener" className="group inline-flex items-start gap-2 text-stone-800 hover:text-red-900">
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-stone-500 group-hover:text-red-900" aria-hidden />
                  <span>
                    <b className="font-semibold">{s.name}</b>: {s.title}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">
            {t("correction")}{" "}
            <Link href="/news/about" className="underline hover:text-stone-950">
              {t("footer.howWeWork")}
            </Link>
          </p>
        </section>

        {article.tags.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <li key={tag} className="rounded-sm bg-stone-100 px-3 py-1 text-xs text-stone-600">
                {tag}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8">
          <ShareButtons url={url} title={article.title} />
        </div>
        {newsConfig.telegram.channelUrl && (
          <p className="mt-4 text-sm">
            <a href={newsConfig.telegram.channelUrl} target="_blank" rel="noopener" className="text-red-800 underline hover:text-red-900">
              {t("telegram.follow")}
            </a>
          </p>
        )}

        {topics.length > 0 && (
          <div className="mt-8">
            <TopicLinks locale={locale} ids={topics} />
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-5 border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("related")}</h2>
            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {related.map((a) => (
                <ArticleCard key={a.id} article={a} locale={locale} />
              ))}
            </div>
          </section>
        )}

        <CommentSection articleId={article.id} initial={comments.map(toPublic)} timeZone={newsConfig.timeZone} />
      </article>

      <Sidebar locale={locale} contentLocale={article.locale} />
    </div>
  );
}
