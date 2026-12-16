import { newsConfig } from "@/lib/news/config";
import { getStore } from "@/lib/news/store";
import { absoluteUrl, articlePath } from "@/lib/news/urls";
import { xmlEscape } from "@/lib/news/xml";

// Rendered per request (never at build time, when the database may be unreachable)
// and cached by the CDN for five minutes.
export const dynamic = "force-dynamic";

/** The site's own RSS feed (main language), for readers, Telegram bots and aggregators. */
export async function GET() {
  const locale = newsConfig.contentLocales[0];
  const articles = await getStore().listArticles({ locale, limit: 50 });
  const items = articles
    .map((a) => {
      const url = absoluteUrl(articlePath(a.locale, a.slug));
      return `    <item>
      <title>${xmlEscape(a.title)}</title>
      <link>${xmlEscape(url)}</link>
      <guid isPermaLink="true">${xmlEscape(url)}</guid>
      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>
      <category>${xmlEscape(a.category)}</category>
      <description>${xmlEscape(a.lead)}</description>
    </item>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(newsConfig.siteName)}</title>
    <link>${xmlEscape(absoluteUrl(`/${locale}/news`))}</link>
    <atom:link href="${xmlEscape(absoluteUrl("/rss.xml"))}" rel="self" type="application/rss+xml" />
    <description>${xmlEscape(newsConfig.siteName)}</description>
    <language>${locale}</language>
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
