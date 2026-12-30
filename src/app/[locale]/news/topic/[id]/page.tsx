import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/news/ArticleCard";
import { FollowButton } from "@/components/news/Follow";
import Sidebar from "@/components/news/Sidebar";
import TopicLinks from "@/components/news/TopicLinks";
import { contentLocaleFor } from "@/lib/news/config";
import { getStore } from "@/lib/news/store";
import { isTopic, TOPIC_IDS, topicsOf } from "@/lib/news/topics";

type Props = { params: Promise<{ locale: string; id: string }> };

export const generateStaticParams = () => [];

/** Topics are read off the articles, so the page looks through the latest ones. */
const LOOK_THROUGH = 400;
const SHOWN = 40;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isTopic(id)) return {};
  const t = await getTranslations({ locale, namespace: "News.topics" });
  return { title: t(`names.${id}`), description: t("about", { topic: t(`names.${id}`) }) };
}

export default async function TopicPage({ params }: Props) {
  const { locale, id } = await params;
  if (!isTopic(id)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.topics" });
  const contentLocale = contentLocaleFor(locale);
  const latest = await getStore().listArticles({ locale: contentLocale, limit: LOOK_THROUGH });
  const articles = latest.filter((a) => topicsOf(a).includes(id)).slice(0, SHOWN);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <main className="min-w-0">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t(`names.${id}`)}</h1>
          <FollowButton id={id} label={t("follow")} followedLabel={t("following")} />
        </div>
        {articles.length === 0 && <p className="text-stone-600">{t("empty")}</p>}
        <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} locale={locale} />
          ))}
        </div>
        <div className="mt-12 border-t-2 border-stone-900 pt-4">
          <TopicLinks locale={locale} my ids={TOPIC_IDS.filter((x) => x !== id)} />
        </div>
      </main>
      <Sidebar locale={locale} contentLocale={contentLocale} />
    </div>
  );
}
