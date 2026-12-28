import type { Metadata } from "next";
import { newsConfig } from "./config";
import { absoluteUrl } from "./urls";

type OpenGraph = NonNullable<Metadata["openGraph"]>;

/** Pages with a picture of their own for messengers: the key in /card/{locale}/{key} and where its texts are. */
export const CARD_PAGES = {
  ai: "ai",
  "ai-free": "ai.free",
  "ai-sites": "ai.sites",
  radar: "radar",
  guides: "guides",
  calculators: "calc",
  "scam-check": "scam",
  "work-hours": "work",
} as const;

export type CardKey = "home" | keyof typeof CARD_PAGES | `guides/${string}` | `story/${string}`;

export const cardUrl = (locale: string, key: CardKey) => absoluteUrl(`/card/${locale}/${key}`);

/** What a messenger or a social network shows for a link to the page. */
export function shareTags(locale: string, key: CardKey, og: OpenGraph): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { siteName: newsConfig.siteName, locale, ...og, images: [{ url: cardUrl(locale, key), width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}
