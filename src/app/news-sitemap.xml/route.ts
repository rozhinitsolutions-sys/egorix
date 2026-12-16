import { newsConfig } from "@/lib/news/config";
import { getStore } from "@/lib/news/store";
import { absoluteUrl, articlePath } from "@/lib/news/urls";
import { xmlEscape } from "@/lib/news/xml";

// Rendered per request (never at build time, when the database may be unreachable)
// and cached by the CDN for five minutes.
export const dynamic = "force-dynamic";

/** Google News sitemap: articles from the last 48 hours only, as Google requires. */
export async function GET() {
  const since = Date.now() - 48 * 3_600_000;
  const articles = (
    await Promise.all(newsConfig.contentLocales.map((locale) => getStore().listArticles({ locale, limit: 1000 })))
  )
    .flat()
    .filter((a) => new Date(a.publishedAt).getTime() >= since);
  const urls = articles
    .map(
      (a) => `  <url>
    <loc>${xmlEscape(absoluteUrl(articlePath(a.locale, a.slug)))}</loc>
    <news:news>
      <news:publication><news:name>${xmlEscape(newsConfig.siteName)}</news:name><news:language>${a.locale}</news:language></news:publication>
      <news:publication_date>${a.publishedAt}</news:publication_date>
      <news:title>${xmlEscape(a.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
