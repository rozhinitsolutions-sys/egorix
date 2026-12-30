import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ArticleCard from "@/components/news/ArticleCard";
import { MyFeed } from "@/components/news/Follow";
import { contentLocaleFor } from "@/lib/news/config";
import { getStore } from "@/lib/news/store";
import { TOPIC_IDS, topicsOf } from "@/lib/news/topics";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const LATEST = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.topics" });
  return { title: t("my"), description: t("intro") };
}

export default async function MyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.topics" });
  const articles = await getStore().listArticles({ locale: contentLocaleFor(locale), limit: LATEST });
  const items = articles.map((a) => ({ id: a.id, topics: topicsOf(a), card: <ArticleCard article={a} locale={locale} /> })).filter((i) => i.topics.length > 0);
  return (
    <main className="max-w-4xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("my")}</h1>
      <p className="mb-6 mt-3 max-w-2xl text-lg leading-relaxed text-stone-700">{t("intro")}</p>
      <MyFeed topics={TOPIC_IDS.map((id) => ({ id, name: t(`names.${id}`) }))} items={items} choose={t("choose")} nothing={t("nothing")} />
    </main>
  );
}
