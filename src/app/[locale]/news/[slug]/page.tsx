import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import ArticleView from "@/components/news/ArticleView";
import { cardUrl } from "@/lib/news/share-card";
import { getStore } from "@/lib/news/store";
import type { Article } from "@/lib/news/types";
import { absoluteUrl, articlePath } from "@/lib/news/urls";

type Params = Promise<{ locale: string; slug: string }>;

export const generateStaticParams = () => [];

/** Needed twice, for the head and for the body of the page. */
const load = cache(async (slug: string): Promise<Article | null> => {
  const article = await getStore().getArticleBySlug(decodeURIComponent(slug));
  return article?.status === "published" ? article : null;
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const article = await load(slug);
  if (!article) return {};
  const url = absoluteUrl(articlePath(article.locale, article.slug));
  return {
    title: article.title,
    description: article.lead,
    alternates: { canonical: url },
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
  return <ArticleView article={article} locale={locale} />;
}
