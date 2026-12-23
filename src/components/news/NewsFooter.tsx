import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { newsConfig } from "@/lib/news/config";

export default async function NewsFooter({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.footer" });
  const ads = await getTranslations({ locale, namespace: "News.ads" });
  return (
    <footer className="mt-20 border-t border-white/10">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-neutral-500 md:grid-cols-[1fr_auto]">
        <div className="max-w-2xl space-y-2">
          <div className="text-base font-bold text-white">
            {newsConfig.siteName}
            <span className="text-cyan-400">.</span>
          </div>
          <p>{t("about")}</p>
          <p>{t("rights")}</p>
          <p>© {new Date().getFullYear()} {newsConfig.siteName}</p>
        </div>
        <div className="flex items-start gap-4">
          {newsConfig.ads.contact && (
            <Link href="/news/advertise" className="hover:text-white">
              {ads("title")}
            </Link>
          )}
          <a href="/rss.xml" className="hover:text-white">
            {t("rss")}
          </a>
        </div>
      </div>
    </footer>
  );
}
