import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { newsConfig } from "@/lib/news/config";
import { AI_TOOLS_UPDATED } from "@/lib/news/ai-tools";
import { GUIDES } from "@/lib/news/guides";
import { RADAR_CHECKED } from "@/lib/news/radar";
import { getStore } from "@/lib/news/store";
import { TOPIC_IDS } from "@/lib/news/topics";
import { CATEGORY_IDS } from "@/lib/news/types";
import { absoluteUrl, articlePath } from "@/lib/news/urls";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = routing.locales.flatMap((locale) => [
    { url: absoluteUrl(`/${locale}`), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: absoluteUrl(`/${locale}/news/video`), changeFrequency: "hourly" as const, priority: 0.6 },
    { url: absoluteUrl(`/${locale}/news/calculators`), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: absoluteUrl(`/${locale}/news/work-hours`), changeFrequency: "weekly" as const, priority: 0.9 },
    { url: absoluteUrl(`/${locale}/news/scam-check`), changeFrequency: "monthly" as const, priority: 0.8 },
    { url: absoluteUrl(`/${locale}/news/about`), changeFrequency: "monthly" as const, priority: 0.3 },
    { url: absoluteUrl(`/${locale}/news`), changeFrequency: "always" as const, priority: 1 },
    ...TOPIC_IDS.map((id) => ({ url: absoluteUrl(`/${locale}/news/topic/${id}`), changeFrequency: "daily" as const, priority: 0.7 })),
    ...CATEGORY_IDS.map((c) => ({ url: absoluteUrl(`/${locale}/news/category/${c}`), changeFrequency: "hourly" as const, priority: 0.7 })),
  ]);
  const articles = (
    await Promise.all(newsConfig.contentLocales.map((locale) => getStore().listArticles({ locale, limit: 5000 })))
  ).flat();
  return [
    ...pages,
    { url: absoluteUrl("/ru/news/ai"), lastModified: AI_TOOLS_UPDATED, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: absoluteUrl("/ru/news/ai/free"), lastModified: AI_TOOLS_UPDATED, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: absoluteUrl("/ru/news/ai/sites"), changeFrequency: "monthly" as const, priority: 0.7 },
    { url: absoluteUrl("/ru/news/radar"), lastModified: RADAR_CHECKED, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: absoluteUrl("/ru/news/guides"), changeFrequency: "weekly" as const, priority: 0.8 },
    ...GUIDES.map((g) => ({ url: absoluteUrl(`/ru/news/guides/${g.slug}`), lastModified: g.checked, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...articles.map((a) => ({
      url: absoluteUrl(articlePath(a.locale, a.slug)),
      lastModified: a.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
