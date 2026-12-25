"use client";

import { useSyncExternalStore } from "react";
import { relativeTime } from "@/lib/news/intl";

const MINUTE = 60_000;

const everyMinute = (tick: () => void) => {
  const timer = setInterval(tick, MINUTE);
  return () => clearInterval(timer);
};

/**
 * The date as the server wrote it. For fresh news the browser turns it into "5 minutes
 * ago": the page itself is kept for hours and must not say so.
 */
export default function TimeAgo({ iso, date, locale }: { iso: string; date: string; locale: string }) {
  const now = useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / MINUTE) * MINUTE, () => null);
  return <time dateTime={iso}>{(now !== null && relativeTime(iso, locale, now)) || date}</time>;
}
