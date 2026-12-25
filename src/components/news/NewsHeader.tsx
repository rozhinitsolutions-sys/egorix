import { getTranslations } from "next-intl/server";
import { newsConfig } from "@/lib/news/config";
import { CATEGORY_IDS } from "@/lib/news/types";
import CategoryNav from "./CategoryNav";
import { TopLine } from "./LiveWidgets";
import NewsLanguageSwitcher from "./NewsLanguageSwitcher";
import NewsLink from "./NewsLink";

export default async function NewsHeader({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const nav = [
    { href: "/news", label: t("home") },
    { href: "/news/guides", label: t("guides.title") },
    { href: "/news/calculators", label: t("calc.title") },
    ...CATEGORY_IDS.map((id) => ({ href: `/news/category/${id}`, label: t(`categories.${id}`) })),
    ...(newsConfig.videos.enabled ? [{ href: "/news/video", label: t("video.title") }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-stone-900 bg-white">
      <div className="border-b border-stone-200 text-xs text-stone-600">
        <TopLine />
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <NewsLink href="/news" className="font-serif text-2xl font-bold tracking-tight text-stone-950 md:text-4xl">
          {newsConfig.siteName}
        </NewsLink>
        <NewsLanguageSwitcher />
      </div>
      <div className="mx-auto max-w-7xl px-4">
        <CategoryNav items={nav} label={t("sections")} />
      </div>
    </header>
  );
}
