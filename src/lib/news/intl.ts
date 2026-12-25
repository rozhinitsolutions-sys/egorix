/*
 * Formatting that runs in the browser too, so nothing here may read the site's settings.
 *
 * Chrome says it knows Kazakh but writes "-5 min" and "2026 M12 25". So Kazakh takes its
 * numbers from Russian, where they look the same, and the few words are written here.
 */
const known = (locale: string) => (locale === "kk" ? "ru" : locale);

/** "5 минут назад" for the last day, null for anything older: the date says more then. */
export function relativeTime(iso: string, locale: string, now: number): string | null {
  const minutes = Math.round((now - Date.parse(iso)) / 60_000);
  if (minutes < 0 || minutes >= 24 * 60) return null;
  const [value, unit] = minutes < 60 ? [Math.max(1, minutes), "minute" as const] : [Math.round(minutes / 60), "hour" as const];
  if (locale === "kk") return `${value} ${unit === "minute" ? "минут" : "сағат"} бұрын`;
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-value, unit);
}

/** "25 дек., 19:40"; in Kazakh "25.12, 19:40". */
export function formatShortTime(iso: string, locale: string, timeZone: string): string {
  const month = locale === "kk" ? "2-digit" : "short";
  return new Intl.DateTimeFormat(known(locale), { day: "numeric", month, hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(iso));
}

export function formatNumber(value: number, locale: string, digits = 2): string {
  return new Intl.NumberFormat(known(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

/** "+3°", "−7°" (true minus sign), "0°". */
export function formatTemp(t: number): string {
  return `${t > 0 ? "+" : t < 0 ? "\u2212" : ""}${Math.abs(t)}°`;
}

/** The date in a time zone, as YYYY-MM-DD. */
export function dayIn(timeZone: string, now = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
