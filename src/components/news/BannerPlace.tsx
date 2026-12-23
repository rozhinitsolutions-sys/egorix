import { getTranslations } from "next-intl/server";
import { BANNER_SLOTS, bannersFor } from "@/lib/news/banners";
import type { BannerSlot } from "@/lib/news/types";
import BannerView from "./BannerView";

/** A place for advertising. Takes no room while nothing is sold. */
export default async function BannerPlace({ slot, locale }: { slot: BannerSlot; locale: string }) {
  const banners = await bannersFor(slot);
  if (banners.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "News.ads" });
  const { width, height } = BANNER_SLOTS[slot];
  return (
    <BannerView
      banners={banners.map(({ id, link, imageUrl, advertiser }) => ({ id, link, imageUrl, advertiser }))}
      label={t("label")}
      width={width}
      height={height}
    />
  );
}
