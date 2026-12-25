import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Feed from "@/components/news/Feed";
import { isCategory } from "@/lib/news/config";
import { pageNumber } from "@/lib/news/paging";

type Params = Promise<{ locale: string; category: string; page: string }>;

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, category, page } = await params;
  if (!isCategory(category)) return {};
  const t = await getTranslations({ locale, namespace: "News" });
  return { title: `${t(`categories.${category}`)} — ${t("page", { page })}` };
}

export default async function OlderInCategory({ params }: { params: Params }) {
  const { locale, category, page } = await params;
  if (!isCategory(category)) notFound();
  setRequestLocale(locale);
  return <Feed locale={locale} category={category} page={pageNumber(page) ?? notFound()} />;
}
