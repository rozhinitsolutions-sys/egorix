import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { daysAgoIso, formatNumber, formatTemp } from "@/lib/news/format";
import { getStore } from "@/lib/news/store";
import { getCrypto } from "@/lib/news/widgets/crypto";
import { getRates } from "@/lib/news/widgets/currency";
import { CONDITION_ICON, getWeather, type AqiLevel } from "@/lib/news/widgets/weather";
import { cn } from "@/lib/utils";

export function WidgetBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">{title}</h2>
      {children}
    </section>
  );
}

export function WidgetSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="mb-4 h-3 w-24 animate-pulse rounded bg-white/10" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="mb-3 h-5 animate-pulse rounded bg-white/5" />
      ))}
    </div>
  );
}

const AQI_COLOR: Record<AqiLevel, string> = {
  good: "bg-emerald-400",
  moderate: "bg-yellow-300",
  sensitive: "bg-orange-400",
  unhealthy: "bg-red-500",
  veryUnhealthy: "bg-purple-500",
  hazardous: "bg-rose-900",
};

function Change({ value, locale, digits = 2, suffix = "" }: { value: number | null; locale: string; digits?: number; suffix?: string }) {
  if (value === null || Math.abs(value) < 10 ** -digits / 2) return <span className="w-16 text-right text-xs text-neutral-500">—</span>;
  const up = value > 0;
  return (
    <span className={cn("w-16 text-right text-xs tabular-nums", up ? "text-emerald-400" : "text-rose-400")}>
      {up ? "▲" : "▼"} {formatNumber(Math.abs(value), locale, digits)}
      {suffix}
    </span>
  );
}

export async function WeatherWidget({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.widgets" });
  const cities = await getWeather();
  return (
    <WidgetBox title={t("weather")}>
      {cities.length === 0 && <p className="text-sm text-neutral-500">{t("noData")}</p>}
      <ul className="space-y-4">
        {cities.map((w) => (
          <li key={w.city.id} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-white">{w.city.name[locale] ?? w.city.name.ru}</div>
              <div className="text-xs text-neutral-400">
                {t(`conditions.${w.condition}`)} · {t("wind", { speed: w.wind })}
              </div>
              {w.aqi !== null && w.aqiLevel && (
                <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-400">
                  <span className={cn("inline-block h-2 w-2 rounded-full", AQI_COLOR[w.aqiLevel])} aria-hidden />
                  {t("airQuality")}: {w.aqi} · {t(`aqi.${w.aqiLevel}`)}
                </div>
              )}
            </div>
            <div className="shrink-0 whitespace-nowrap text-right">
              <div className="text-2xl font-bold tabular-nums text-white">
                <span className="mr-1 text-xl" aria-hidden>
                  {CONDITION_ICON[w.condition][w.isDay ? "day" : "night"]}
                </span>
                {formatTemp(w.temp)}
              </div>
              <div className="text-xs text-neutral-500">{t("feelsLike", { temp: formatTemp(w.feelsLike) })}</div>
            </div>
          </li>
        ))}
      </ul>
    </WidgetBox>
  );
}

const CURRENCY_SIGN: Record<string, string> = { KZT: "₸", RUB: "₽", USD: "$", EUR: "€" };

export async function CurrencyWidget({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.widgets" });
  const data = await getRates();
  return (
    <WidgetBox title={t("currency")}>
      {!data && <p className="text-sm text-neutral-500">{t("noData")}</p>}
      {data && (
        <>
          <ul className="space-y-2.5">
            {data.rates.map((r) => (
              <li key={r.code} className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-neutral-200">
                  {r.nominal > 1 ? `${r.nominal} ` : ""}
                  {r.code}
                </span>
                <span className="ml-auto tabular-nums text-white">
                  {formatNumber(r.value, locale)} {CURRENCY_SIGN[data.base] ?? data.base}
                </span>
                <Change value={r.change} locale={locale} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] text-neutral-500">{t("currencySource", { source: data.provider, date: data.date })}</p>
        </>
      )}
    </WidgetBox>
  );
}

export async function CryptoWidget({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.widgets" });
  const coins = await getCrypto();
  if (coins.length === 0) return null;
  return (
    <WidgetBox title={t("crypto")}>
      <ul className="space-y-2.5">
        {coins.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-neutral-200">{c.symbol}</span>
            <span className="ml-auto tabular-nums text-white">${formatNumber(c.usd, locale, c.usd > 100 ? 0 : 2)}</span>
            <Change value={c.change24h} locale={locale} digits={1} suffix="%" />
          </li>
        ))}
      </ul>
    </WidgetBox>
  );
}

export async function MostDiscussed({ locale, contentLocale }: { locale: string; contentLocale: string }) {
  const t = await getTranslations({ locale, namespace: "News" });
  const store = getStore();
  const top = await store.mostDiscussed(daysAgoIso(3), 10);
  const articles = await store.getArticlesByIds(top.map((x) => x.articleId));
  const rows = top
    .map((x) => ({ ...x, article: articles.find((a) => a.id === x.articleId) }))
    .filter((x) => x.article && x.article.status === "published" && x.article.locale === contentLocale)
    .slice(0, 5);
  if (rows.length === 0) return null;
  return (
    <WidgetBox title={t("mostDiscussed")}>
      <ol className="space-y-3">
        {rows.map((x, i) => (
          <li key={x.articleId} className="flex gap-3">
            <span className="text-lg font-bold tabular-nums text-cyan-400/80">{i + 1}</span>
            <Link href={`/news/${x.article!.slug}`} className="text-sm leading-snug text-neutral-200 hover:text-cyan-300">
              {x.article!.title}
              <span className="ml-2 text-xs text-neutral-500">💬 {x.count}</span>
            </Link>
          </li>
        ))}
      </ol>
    </WidgetBox>
  );
}
