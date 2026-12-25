import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import VideoPlayer from "@/components/news/VideoPlayer";
import { getVideos } from "@/lib/news/videos";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.video" });
  return { title: t("title"), description: t("note") };
}

export default async function VideoPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.video" });
  const videos = await getVideos();
  return (
    <main>
      <h1 className="text-3xl font-serif font-bold tracking-tight text-stone-950 md:text-4xl">{t("title")}</h1>
      <p className="mt-2 text-sm text-stone-500">{t("note")}</p>
      {videos.length === 0 && <p className="mt-10 text-stone-600">{t("empty")}</p>}
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((v) => (
          <VideoPlayer key={v.id} video={v} />
        ))}
      </div>
    </main>
  );
}
