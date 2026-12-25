import { cache } from "react";
import { newsConfig } from "./config";
import { dayIn } from "./intl";
import { getStore } from "./store";
import { coversDay, type Banner, type BannerSlot } from "./types";

/** Picture sizes are twice the size on the page, for sharp screens. */
export const BANNER_SLOTS: Record<BannerSlot, { label: string; width: number; height: number }> = {
  top: { label: "Верх страницы", width: 1940, height: 250 },
  feed: { label: "В ленте новостей", width: 1600, height: 400 },
  article: { label: "Под текстом статьи", width: 1600, height: 400 },
  sidebar: { label: "Правая колонка", width: 600, height: 500 },
};

export const SLOT_IDS = Object.keys(BANNER_SLOTS) as BannerSlot[];

/** The date in the site's time zone, as YYYY-MM-DD. */
export function siteDate(now = Date.now()): string {
  return dayIn(newsConfig.timeZone, now);
}

export function isRunning(b: Banner, today = siteDate()): boolean {
  return b.active && coversDay(b, today);
}

/** A page has up to three places and asks the database once. */
const allBanners = cache(() => getStore().listBanners());

/**
 * Banners of a place that run today or tomorrow: a page is kept for up to a day, and the
 * browser looks at the dates once more. Trouble with banners must never break a page.
 */
export async function bannersFor(slot: BannerSlot): Promise<Banner[]> {
  try {
    const days = [siteDate(), siteDate(Date.now() + 86_400_000)];
    return (await allBanners()).filter((b) => b.slot === slot && days.some((day) => isRunning(b, day)));
  } catch (err) {
    console.error(`banners: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  }
}
