import { getTranslations } from "next-intl/server";
import { getVideos } from "@/lib/news/videos";
import NewsLink from "./NewsLink";
import VideoPlayer from "./VideoPlayer";

/** Three fresh videos for the front page, each from another channel. */
export default async function VideoStrip({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.video" });
  const videos = await getVideos();
  const picked = videos.filter((v, i) => videos.findIndex((o) => o.channel === v.channel) === i).slice(0, 3);
  if (picked.length === 0) return null;
  return (
    <section>
      <div className="mb-5 flex items-center justify-between border-t-2 border-stone-900 pt-3">
        <h2 className="text-sm font-bold text-stone-950">{t("title")}</h2>
        <NewsLink href="/news/video" className="text-sm text-red-800 hover:text-red-900">
          {t("all")}
        </NewsLink>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        {picked.map((v) => (
          <VideoPlayer key={v.id} video={v} />
        ))}
      </div>
    </section>
  );
}
