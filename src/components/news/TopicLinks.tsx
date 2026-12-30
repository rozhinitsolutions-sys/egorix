import { getTranslations } from "next-intl/server";
import { TOPIC_IDS, type TopicId } from "@/lib/news/topics";
import NewsLink from "./NewsLink";

/** Links to the subjects; on the front page also to the reader's own feed. */
export default async function TopicLinks({ locale, ids, my = false }: { locale: string; ids?: TopicId[]; my?: boolean }) {
  const t = await getTranslations({ locale, namespace: "News.topics" });
  const chip = "inline-flex min-h-9 shrink-0 items-center rounded-sm px-3 text-sm";
  return (
    <nav aria-label={t("title")} className="flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap">
      {my && (
        <NewsLink href="/news/my" className={`${chip} bg-stone-900 font-semibold text-white hover:bg-stone-700`}>
          {t("my")}
        </NewsLink>
      )}
      {(ids ?? TOPIC_IDS).map((id) => (
        <NewsLink key={id} href={`/news/topic/${id}`} className={`${chip} bg-stone-100 text-stone-800 hover:bg-stone-200`}>
          {t(`names.${id}`)}
        </NewsLink>
      ))}
    </nav>
  );
}
