import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Feed from "@/components/news/Feed";
import { pageNumber } from "@/lib/news/paging";

type Params = Promise<{ locale: string; page: string }>;

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, page } = await params;
  const t = await getTranslations({ locale, namespace: "News" });
  return { title: `${t("latest")} — ${t("page", { page })}` };
}

export default async function OlderNews({ params }: { params: Params }) {
  const { locale, page } = await params;
  setRequestLocale(locale);
  return <Feed locale={locale} page={pageNumber(page) ?? notFound()} />;
}
