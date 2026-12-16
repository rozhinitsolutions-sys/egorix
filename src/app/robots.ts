import type { MetadataRoute } from "next";
import { newsConfig } from "@/lib/news/config";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/*/news/admin"] }],
    sitemap: [`${newsConfig.siteUrl}/sitemap.xml`, `${newsConfig.siteUrl}/news-sitemap.xml`],
  };
}
