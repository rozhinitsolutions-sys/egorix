import { getTranslations } from "next-intl/server";
import { newsConfig } from "@/lib/news/config";
import NewsLink from "./NewsLink";
import Wordmark from "./Wordmark";

export default async function NewsFooter({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.footer" });
  const ads = await getTranslations({ locale, namespace: "News.ads" });
  return (
    <footer className="mt-20 border-t border-stone-900">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-stone-500 md:grid-cols-[1fr_auto]">
        <div className="max-w-2xl space-y-2">
          <div className="font-serif text-xl font-bold text-stone-950">
            <Wordmark />
          </div>
          <p>{t("about")}</p>
          <p>{t("rights")}</p>
          <p>© {new Date().getFullYear()} {newsConfig.siteName}</p>
        </div>
        <div className="flex items-start gap-4">
          <NewsLink href="/news/about" className="hover:text-stone-950">
            {t("howWeWork")}
          </NewsLink>
          {newsConfig.ads.contact && (
            <NewsLink href="/news/advertise" className="hover:text-stone-950">
              {ads("title")}
            </NewsLink>
          )}
          {newsConfig.telegram.channelUrl && (
            <a href={newsConfig.telegram.channelUrl} target="_blank" rel="noopener" className="hover:text-stone-950">
              Telegram
            </a>
          )}
          <a href="/rss.xml" className="hover:text-stone-950">
            {t("rss")}
          </a>
        </div>
      </div>
    </footer>
  );
}
