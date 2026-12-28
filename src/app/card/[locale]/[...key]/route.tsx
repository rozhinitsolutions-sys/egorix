import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import { routing } from "@/i18n/routing";
import { newsConfig } from "@/lib/news/config";
import { findGuide } from "@/lib/news/guides";
import { CARD_PAGES } from "@/lib/news/share-card";
import { getStore } from "@/lib/news/store";
import { wordmarkParts } from "@/lib/news/wordmark";

const SUBSETS = ["latin", "cyrillic", "cyrillic-ext", "latin-ext"];

const fonts = Promise.all(
  SUBSETS.map(async (name) => ({ name, weight: 700 as const, data: await readFile(join(process.cwd(), "assets/fonts", `source-serif-4-${name}-700-normal.woff`)) })),
);

/** The texts come from the site only: the address cannot carry words of a stranger. */
async function textsOf(locale: string, [page, slug, ...rest]: string[]): Promise<{ label: string; title: string } | null> {
  const t = await getTranslations({ locale, namespace: "News" });
  if (rest.length) return null;
  if (page === "guides" && slug) {
    const guide = findGuide(slug);
    return guide ? { label: t("guides.title"), title: guide.title } : null;
  }
  if (page === "story" && slug) {
    const article = await getStore().getArticleBySlug(slug);
    return article?.status === "published" ? { label: t(`categories.${article.category}`), title: article.title } : null;
  }
  if (slug) return null;
  if (page === "home") return { label: "", title: t("tagline") };
  if (Object.hasOwn(CARD_PAGES, page)) return { label: "", title: t(`${CARD_PAGES[page as keyof typeof CARD_PAGES]}.title`) };
  return null;
}

/** The picture a messenger shows beside a link: 1200 × 630, the size they all ask for. */
export async function GET(_: Request, { params }: { params: Promise<{ locale: string; key: string[] }> }) {
  const { locale, key } = await params;
  const texts = hasLocale(routing.locales, locale) ? await textsOf(locale, key) : null;
  if (!texts) return new Response("Not found", { status: 404 });
  const { title, label } = texts;
  const size = title.length > 110 ? 52 : title.length > 70 ? 62 : 76;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fff", padding: "56px 72px", fontFamily: SUBSETS.join(", "), color: "#0c0a09" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "4px solid #0c0a09", paddingBottom: 24 }}>
          <div style={{ display: "flex", fontSize: 46, letterSpacing: -1 }}>
            {wordmarkParts(newsConfig.siteName).map((p, i) => (
              <span key={i} style={{ color: p.accent ? "#991b1b" : "#0c0a09", whiteSpace: "pre" }}>
                {p.text}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#991b1b" }}>{label}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", fontSize: size, lineHeight: 1.15, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: "flex", width: 120, height: 10, background: "#991b1b" }} />
      </div>
    ),
    { width: 1200, height: 630, fonts: await fonts, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
