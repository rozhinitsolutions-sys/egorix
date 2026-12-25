import { setRequestLocale } from "next-intl/server";
import Feed from "@/components/news/Feed";

// For the videos and the comment counts. New articles appear at once.
export const revalidate = 3600;

export const generateStaticParams = () => [];

export default async function NewsHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Feed locale={locale} page={1} />;
}
