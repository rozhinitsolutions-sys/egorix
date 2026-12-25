import { newsConfig } from "./config";

const INTL_LOCALE: Record<string, string> = { ru: "ru-RU", kk: "kk-KZ", en: "en-GB" };

export function intlLocale(locale: string): string {
  return INTL_LOCALE[locale] ?? locale;
}

export function formatDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: newsConfig.timeZone,
  }).format(new Date(iso));
}

export function formatToday(locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: newsConfig.timeZone,
  }).format(new Date());
}

/** "Суббота, 26 декабря" */
export function formatDay(now: number, locale: string): string {
  const day = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "long", day: "numeric", month: "long", timeZone: newsConfig.timeZone }).format(now);
  return day.charAt(0).toUpperCase() + day.slice(1);
}

/** "5 минут назад" for the last day, the date and time after that. */
export function timeAgo(iso: string, locale: string, now = Date.now()): string {
  const diffMin = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (diffMin >= 24 * 60 || diffMin < 0) return formatDateTime(iso, locale);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  if (diffMin < 60) return rtf.format(-Math.max(1, diffMin), "minute");
  return rtf.format(-Math.round(diffMin / 60), "hour");
}

export function formatNumber(value: number, locale: string, digits = 2): string {
  return new Intl.NumberFormat(intlLocale(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

export function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

/** "+3°", "−7°" (true minus sign), "0°". */
export function formatTemp(t: number): string {
  return `${t > 0 ? "+" : t < 0 ? "\u2212" : ""}${Math.abs(t)}°`;
}
