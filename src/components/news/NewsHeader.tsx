import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/routing";
import { newsConfig } from "@/lib/news/config";
import { formatNumber, formatTemp, formatToday } from "@/lib/news/format";
import { CATEGORY_IDS } from "@/lib/news/types";
import { getRates } from "@/lib/news/widgets/currency";
import { CONDITION_ICON, getWeather } from "@/lib/news/widgets/weather";
import CategoryNav from "./CategoryNav";
import NewsLanguageSwitcher from "./NewsLanguageSwitcher";

async function Ticker({ locale }: { locale: string }) {
  const [rates, weather] = await Promise.all([getRates(), getWeather()]);
  const city = weather[0];
  const sign = rates?.base === "KZT" ? "₸" : rates?.base === "RUB" ? "₽" : "";
  return (
    <div className="ml-auto flex items-center gap-4 tabular-nums">
      {city && (
        <span>
          {city.city.name[locale] ?? city.city.name.ru} {CONDITION_ICON[city.condition][city.isDay ? "day" : "night"]}{" "}
          <b className="text-white">{formatTemp(city.temp)}</b>
        </span>
      )}
      {rates?.rates.slice(0, 2).map((r) => (
        <span key={r.code}>
          {r.code} <b className="text-white">{formatNumber(r.value / r.nominal, locale)}</b>
          {sign}
        </span>
      ))}
    </div>
  );
}

export default async function NewsHeader({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const nav = [
    { href: "/news", label: t("home") },
    ...CATEGORY_IDS.map((id) => ({ href: `/news/category/${id}`, label: t(`categories.${id}`) })),
    ...(newsConfig.videos.enabled ? [{ href: "/news/video", label: t("video.title") }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050505]/85 backdrop-blur-xl">
      <div className="border-b border-white/5 text-xs text-neutral-400">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
          <span className="hidden first-letter:uppercase sm:inline">{formatToday(locale)}</span>
          <Suspense fallback={null}>
            <Ticker locale={locale} />
          </Suspense>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/news" className="text-xl font-black tracking-tight text-white md:text-2xl">
          {newsConfig.siteName}
          <span className="text-cyan-400">.</span>
        </Link>
        <NewsLanguageSwitcher />
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-3">
        <CategoryNav items={nav} />
      </div>
    </header>
  );
}
