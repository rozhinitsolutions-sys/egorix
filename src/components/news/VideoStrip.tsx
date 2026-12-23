import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getVideos } from "@/lib/news/videos";
import VideoPlayer from "./VideoPlayer";

/** Three fresh videos for the front page, each from another channel. */
export default async function VideoStrip({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.video" });
  const videos = await getVideos();
  const picked = videos.filter((v, i) => videos.findIndex((o) => o.channel === v.channel) === i).slice(0, 3);
  if (picked.length === 0) return null;
  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">{t("title")}</h2>
        <Link href="/news/video" className="text-sm text-cyan-400 hover:text-cyan-300">
          {t("all")}
        </Link>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        {picked.map((v) => (
          <VideoPlayer key={v.id} video={v} />
        ))}
      </div>
    </section>
  );
}
