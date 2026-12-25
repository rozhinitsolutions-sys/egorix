import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import ArticleView from "@/components/news/ArticleView";
import { isAdmin } from "@/lib/news/auth";
import { getStore } from "@/lib/news/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Предпросмотр", robots: { index: false, follow: false } };

/** An article that readers do not see yet. The public page knows no editor: its copy is the same for everyone. */
export default async function PreviewPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!(await isAdmin())) redirect(`/${locale}/news/admin`);
  const article = await getStore().getArticleBySlug(decodeURIComponent(slug));
  if (!article) notFound();
  return <ArticleView article={article} locale={locale} />;
}
