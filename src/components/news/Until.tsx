"use client";

import { useToday } from "./useToday";

/** Hides its content after `day` (YYYY-MM-DD, inclusive), even in a copy of the page built before. */
export default function Until({ day, timeZone, children }: { day: string; timeZone: string; children: React.ReactNode }) {
  const today = useToday(timeZone);
  return today !== null && today > day ? null : children;
}
