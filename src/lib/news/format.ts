import { newsConfig } from "./config";

/* Dates written on the server, which knows Kazakh. The browser has its own helpers in intl.ts. */

const INTL_LOCALE: Record<string, string> = { ru: "ru-RU", kk: "kk-KZ", en: "en-GB" };

function format(at: Date, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale] ?? locale, { ...options, timeZone: newsConfig.timeZone }).format(at);
}

export function formatDateTime(iso: string, locale: string): string {
  return format(new Date(iso), locale, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

export function formatToday(locale: string): string {
  return format(new Date(), locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}
