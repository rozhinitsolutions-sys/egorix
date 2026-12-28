import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/routing";
import { newsConfig } from "@/lib/news/config";
import { formatNumber, formatTemp, formatToday } from "@/lib/news/format";
import { CATEGORY_IDS, type CategoryId } from "@/lib/news/types";
import { getRates } from "@/lib/news/widgets/currency";
import { getWeather } from "@/lib/news/widgets/weather";
import CategoryNav from "./CategoryNav";
import NewsLanguageSwitcher from "./NewsLanguageSwitcher";
import Wordmark from "./Wordmark";

/** What the site is about goes before the rest of the news. */
const MAIN_CATEGORIES: CategoryId[] = ["tech", "economy", "kazakhstan"];

async function Ticker({ locale }: { locale: string }) {
  const [rates, weather] = await Promise.all([getRates(), getWeather()]);
  const city = weather[0];
  const sign = rates?.base === "KZT" ? "₸" : rates?.base === "RUB" ? "₽" : "";
  return (
    <div className="ml-auto flex items-center gap-4 tabular-nums">
      {city && (
        <span>
          {city.city.name[locale] ?? city.city.name.ru}{" "}
          <b className="text-stone-950">{formatTemp(city.temp)}</b>
        </span>
      )}
      {rates?.rates.slice(0, 2).map((r) => (
        <span key={r.code}>
          {r.code} <b className="text-stone-950">{formatNumber(r.value / r.nominal, locale)}</b>
          {sign}
        </span>
      ))}
    </div>
  );
}

export default async function NewsHeader({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const category = (id: CategoryId) => ({ href: `/news/category/${id}`, label: t(`categories.${id}`) });
  const nav = [
    ...MAIN_CATEGORIES.map(category),
    { href: "/news/ai", label: t("ai.nav") },
    { href: "/news/work-hours", label: t("work.nav") },
    { href: "/news/radar", label: t("radar.nav") },
    { href: "/news/guides", label: t("guides.title") },
    { href: "/news/calculators", label: t("calc.title") },
    { href: "/news/scam-check", label: t("scam.nav") },
  ];
  const more = [
    ...CATEGORY_IDS.filter((id) => !MAIN_CATEGORIES.includes(id)).map(category),
    ...(newsConfig.videos.enabled ? [{ href: "/news/video", label: t("video.title") }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-stone-900 bg-white">
      <div className="border-b border-stone-200 text-xs text-stone-600">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
          <span className="hidden first-letter:uppercase sm:inline">{formatToday(locale)}</span>
          <Suspense fallback={null}>
            <Ticker locale={locale} />
          </Suspense>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/news" className="font-serif text-2xl font-bold tracking-tight text-stone-950 md:text-4xl">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/news/search" aria-label={t("search.title")} className="p-2 text-stone-700 hover:text-red-800">
            <Search className="h-5 w-5" aria-hidden />
          </Link>
          <NewsLanguageSwitcher />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4">
        <CategoryNav items={nav} more={more} moreLabel={t("moreSections")} />
      </div>
    </header>
  );
}
