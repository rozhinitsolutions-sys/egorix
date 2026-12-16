import { setRequestLocale } from "next-intl/server";
import Feed from "@/components/news/Feed";

export const revalidate = 60;

export default async function NewsHome({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  return <Feed locale={locale} page={page} />;
}
