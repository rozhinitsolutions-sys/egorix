"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { formatNumber, formatTemp } from "@/lib/news/intl";
import type { WidgetData } from "@/lib/news/widgets";
import type { AqiLevel } from "@/lib/news/widgets/weather";
import { cn } from "@/lib/utils";
import { WidgetBox, WidgetSkeleton } from "./WidgetBox";

const KEEP_MS = 10 * 60_000;
let last: { answer: Promise<WidgetData | null>; at: number } | null = null;

/** One request for all widgets on the page, and for the next pages of the same visit. */
function load(): Promise<WidgetData | null> {
  if (!last || Date.now() - last.at > KEEP_MS) {
    const answer = fetch("/api/widgets")
      .then((res) => (res.ok ? (res.json() as Promise<WidgetData>) : null))
      .catch(() => null);
    last = { answer, at: Date.now() };
    void answer.then((data) => {
      if (!data) last = null;
    });
  }
  return last.answer;
}

/** undefined while loading, null when nothing came. */
function useWidgets(): WidgetData | null | undefined {
  const [data, setData] = useState<WidgetData | null>();
  useEffect(() => {
    let shown = true;
    void load().then((d) => {
      if (shown) setData(d);
    });
    return () => {
      shown = false;
    };
  }, []);
  return data;
}

const CURRENCY_SIGN: Record<string, string> = { KZT: "₸", RUB: "₽", USD: "$", EUR: "€" };

/** The date, the first city and the two main rates, for the top line of the page. */
export function TopLine() {
  const locale = useLocale();
  const data = useWidgets();
  const city = data?.weather[0];
  const rates = data?.rates;
  return (
    // The height is kept while loading, so that the page does not jump.
    <div className="mx-auto flex min-h-7 max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
      <span className="hidden first-letter:uppercase sm:inline-block">{data?.today[locale]}</span>
      <div className="ml-auto flex items-center gap-4 tabular-nums">
        {city && (
          <span>
            {city.city.name[locale] ?? city.city.name.ru} <b className="text-stone-950">{formatTemp(city.temp)}</b>
          </span>
        )}
        {rates?.rates.slice(0, 2).map((r) => (
          <span key={r.code}>
            {r.code} <b className="text-stone-950">{formatNumber(r.value / r.nominal, locale)}</b>
            {CURRENCY_SIGN[rates.base]}
          </span>
        ))}
      </div>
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

export function WeatherWidget() {
  const locale = useLocale();
  const t = useTranslations("News.widgets");
  const data = useWidgets();
  if (data === undefined) return <WidgetSkeleton rows={3} />;
  return (
    <WidgetBox title={t("weather")}>
      {!data?.weather.length && <p className="text-sm text-stone-500">{t("noData")}</p>}
      <ul className="space-y-4">
        {data?.weather.map((w) => (
          <li key={w.city.id} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-stone-950">{w.city.name[locale] ?? w.city.name.ru}</div>
              <div className="text-xs text-stone-600">
                {t(`conditions.${w.condition}`)} · {t("wind", { speed: w.wind })}
              </div>
              {w.aqi !== null && w.aqiLevel && (
                <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-600">
                  <span className={cn("inline-block h-2 w-2 rounded-full", AQI_COLOR[w.aqiLevel])} aria-hidden />
                  {t("airQuality")}: {w.aqi} · {t(`aqi.${w.aqiLevel}`)}
                </div>
              )}
            </div>
            <div className="shrink-0 whitespace-nowrap text-right">
              <div className="text-2xl font-bold tabular-nums text-stone-950">{formatTemp(w.temp)}</div>
              <div className="text-xs text-stone-500">{t("feelsLike", { temp: formatTemp(w.feelsLike) })}</div>
            </div>
          </li>
        ))}
      </ul>
    </WidgetBox>
  );
}

function Change({ value, locale, digits = 2, suffix = "" }: { value: number | null; locale: string; digits?: number; suffix?: string }) {
  if (value === null || Math.abs(value) < 10 ** -digits / 2) return <span className="w-16 text-right text-xs text-stone-500">—</span>;
  const up = value > 0;
  return (
    <span className={cn("w-16 text-right text-xs tabular-nums", up ? "text-emerald-700" : "text-red-700")}>
      {up ? "▲" : "▼"} {formatNumber(Math.abs(value), locale, digits)}
      {suffix}
    </span>
  );
}

export function CurrencyWidget() {
  const locale = useLocale();
  const t = useTranslations("News.widgets");
  const data = useWidgets();
  if (data === undefined) return <WidgetSkeleton rows={4} />;
  const rates = data?.rates;
  return (
    <WidgetBox title={t("currency")}>
      {!rates && <p className="text-sm text-stone-500">{t("noData")}</p>}
      {rates && (
        <>
          <ul className="space-y-2.5">
            {rates.rates.map((r) => (
              <li key={r.code} className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-stone-800">
                  {r.nominal > 1 ? `${r.nominal} ` : ""}
                  {r.code}
                </span>
                <span className="ml-auto tabular-nums text-stone-950">
                  {formatNumber(r.value, locale)} {CURRENCY_SIGN[rates.base] ?? rates.base}
                </span>
                <Change value={r.change} locale={locale} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] text-stone-500">{t("currencySource", { source: rates.provider, date: rates.date })}</p>
        </>
      )}
    </WidgetBox>
  );
}

export function CryptoWidget() {
  const locale = useLocale();
  const t = useTranslations("News.widgets");
  const data = useWidgets();
  if (data === undefined) return <WidgetSkeleton rows={2} />;
  if (!data?.crypto.length) return null;
  return (
    <WidgetBox title={t("crypto")}>
      <ul className="space-y-2.5">
        {data.crypto.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-stone-800">{c.symbol}</span>
            <span className="ml-auto tabular-nums text-stone-950">${formatNumber(c.usd, locale, c.usd > 100 ? 0 : 2)}</span>
            <Change value={c.change24h} locale={locale} digits={1} suffix="%" />
          </li>
        ))}
      </ul>
    </WidgetBox>
  );
}
