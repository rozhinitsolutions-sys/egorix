import { newsConfig } from "./config";
import { getStore } from "./store";
import type { Banner, BannerSlot } from "./types";

/** Picture sizes are twice the size on the page, for sharp screens. */
export const BANNER_SLOTS: Record<BannerSlot, { label: string; width: number; height: number }> = {
  top: { label: "Верх страницы", width: 1940, height: 250 },
  feed: { label: "В ленте новостей", width: 1600, height: 400 },
  article: { label: "Под текстом статьи", width: 1600, height: 400 },
  sidebar: { label: "Правая колонка", width: 600, height: 500 },
};

export const SLOT_IDS = Object.keys(BANNER_SLOTS) as BannerSlot[];

/** Today's date in the site's time zone, as YYYY-MM-DD. */
export function siteDate(now = Date.now()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: newsConfig.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Both dates are included; an empty one means no limit. */
export function isRunning(b: Banner, today = siteDate()): boolean {
  return b.active && (!b.startsOn || b.startsOn <= today) && (!b.endsOn || b.endsOn >= today);
}

/** Banners to show in a place now. Trouble with banners must never break a page. */
export async function bannersFor(slot: BannerSlot): Promise<Banner[]> {
  try {
    return (await getStore().listBanners()).filter((b) => b.slot === slot && isRunning(b));
  } catch (err) {
    console.error(`banners: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  }
}
