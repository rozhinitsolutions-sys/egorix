import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Feed from "@/components/news/Feed";
import { isCategory } from "@/lib/news/config";

export const revalidate = 60;

type Params = Promise<{ locale: string; category: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, category } = await params;
  if (!isCategory(category)) return {};
  const t = await getTranslations({ locale, namespace: "News" });
  return { title: t(`categories.${category}`), alternates: { canonical: `/${locale}/news/category/${category}` } };
}

export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<{ page?: string }> }) {
  const { locale, category } = await params;
  if (!isCategory(category)) notFound();
  setRequestLocale(locale);
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  return <Feed locale={locale} category={category} page={page} />;
}
