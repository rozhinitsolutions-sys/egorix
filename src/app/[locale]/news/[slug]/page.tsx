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
import { WidgetBox } from "@/components/news/Widgets";
import { Link } from "@/i18n/routing";
import { isAdmin } from "@/lib/news/auth";
import { toPublic } from "@/lib/news/comments";
import { newsConfig } from "@/lib/news/config";
import { formatDateTime } from "@/lib/news/format";
import { getStore } from "@/lib/news/store";
import { AI_IMAGE_CREDIT, type Article } from "@/lib/news/types";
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
    robots: article.status === "published" ? undefined : { index: false },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.lead,
      url,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      section: article.category,
      tags: article.tags,
      images: article.imageUrl ? [article.imageUrl] : undefined,
    },
    twitter: { card: article.imageUrl ? "summary_large_image" : "summary", title: article.title, description: article.lead },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const article = await load(slug);
  if (!article) notFound();

  const t = await getTranslations({ locale, namespace: "News" });
  const store = getStore();
  const [comments, related] = await Promise.all([
    store.listComments(article.id, "approved"),
    store.listArticles({ locale: article.locale, category: article.category, limit: 5, excludeIds: [article.id] }),
  ]);
  const url = absoluteUrl(articlePath(article.locale, article.slug));
  const category = t(`categories.${article.category}`);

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
    isBasedOn: article.sources.map((s) => s.url),
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="min-w-0 max-w-3xl">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

        {article.status !== "published" && (
          <p className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm text-amber-200">
            Предпросмотр: статус «{article.status}». Читатели эту страницу не видят.
          </p>
        )}

        <nav className="mb-5 flex items-center gap-2 text-sm text-neutral-500">
          <Link href="/news" className="hover:text-white">
            {t("home")}
          </Link>
          <span aria-hidden>/</span>
          <Link href={`/news/category/${article.category}`} className="text-cyan-400 hover:text-cyan-300">
            {category}
          </Link>
        </nav>

        <h1 className="text-3xl font-black leading-tight tracking-tight text-white md:text-[2.6rem] md:leading-[1.15]">{article.title}</h1>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-neutral-500">
          <time dateTime={article.publishedAt}>{formatDateTime(article.publishedAt, locale)}</time>
          <a href="#comments" className="inline-flex items-center gap-1.5 hover:text-white">
            <MessageCircle className="h-4 w-4" aria-hidden />
            {t("commentsCount", { count: comments.length })}
          </a>
        </div>

        {article.imageUrl && (
          <figure className="mt-8">
            <Cover article={article} categoryLabel={category} size="lg" />
            {article.imageCredit && (
              <figcaption className="mt-2 text-xs text-neutral-500">
                {article.imageCredit === AI_IMAGE_CREDIT ? t("aiImage") : `${t("photo")}: ${article.imageCredit}`}
              </figcaption>
            )}
          </figure>
        )}

        <p className="mt-8 text-xl font-medium leading-relaxed text-neutral-100">{article.lead}</p>

        {article.video && (
          <div className="mt-8">
            <VideoPlayer video={article.video} />
          </div>
        )}

        {article.body.length > 0 && (
          <div className="mt-6 space-y-5 text-[17px] leading-8 text-neutral-300">
            {article.body.map((p, i) =>
              p.startsWith("## ") ? (
                <h2 key={i} className="pt-4 text-2xl font-bold text-white">
                  {p.slice(3)}
                </h2>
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
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-sm text-neutral-400">{t("digestNote")}</p>
            <a
              href={article.sources[0].url}
              target="_blank"
              rel="noopener"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-cyan-400 px-5 py-2 text-sm font-semibold text-black hover:bg-cyan-300"
            >
              {t("readAtSource")}: {article.sources[0].name}
              <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </div>
        )}

        <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">{t("sources")}</h2>
          {verified && (
            <p className="mb-3 flex items-start gap-2 text-sm text-neutral-300">
              {verified === "single" ? (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden />
              ) : (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
              )}
              {t(`verification.${verified}`, { count: article.verification?.independentSources ?? 1 })}
            </p>
          )}
          <ul className="space-y-2">
            {article.sources.map((s) => (
              <li key={s.url} className="text-sm">
                <a href={s.url} target="_blank" rel="noopener" className="group inline-flex items-start gap-2 text-neutral-200 hover:text-cyan-300">
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500 group-hover:text-cyan-300" aria-hidden />
                  <span>
                    <b className="font-semibold">{s.name}</b>: {s.title}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {article.aiGenerated && <p className="mt-4 border-t border-white/10 pt-4 text-xs leading-relaxed text-neutral-500">{t("aiNote")}</p>}
        </section>

        {article.tags.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-white/5 px-3 py-1 text-xs text-neutral-400">
                #{tag}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8">
          <ShareButtons url={url} title={article.title} />
        </div>

        <CommentSection articleId={article.id} initial={comments.map(toPublic)} timeZone={newsConfig.timeZone} />
      </article>

      <Sidebar locale={locale} contentLocale={article.locale}>
        {related.length > 0 && (
          <WidgetBox title={t("related")}>
            <div className="-my-3 divide-y divide-white/5">
              {related.map((a) => (
                <ArticleCard key={a.id} article={a} locale={locale} variant="compact" />
              ))}
            </div>
          </WidgetBox>
        )}
      </Sidebar>
    </div>
  );
}
