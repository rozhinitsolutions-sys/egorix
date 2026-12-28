import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import BannerPlace from "@/components/news/BannerPlace";
import NewsFooter from "@/components/news/NewsFooter";
import NewsHeader from "@/components/news/NewsHeader";
import { newsConfig } from "@/lib/news/config";
import { shareTags } from "@/lib/news/share-card";
import { NEXTENGE } from "@/lib/news/wordmark";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News" });
  return {
    metadataBase: new URL(newsConfig.siteUrl),
    title: { default: `${newsConfig.siteName} — ${t("tagline")}`, template: `%s — ${newsConfig.siteName}` },
    description: t("tagline"),
    // Lets Google show the pictures large in Discover and search.
    robots: { "max-image-preview": "large" },
    alternates: { types: { "application/rss+xml": `${newsConfig.siteUrl}/rss.xml` } },
    ...(newsConfig.siteName === NEXTENGE && { icons: { icon: "/brand/nextenge.svg", apple: "/brand/nextenge.png" } }),
    ...shareTags(locale, "home", { type: "website" }),
  };
}

export default async function NewsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="min-h-screen bg-white text-stone-900 [color-scheme:light] selection:bg-stone-900 selection:text-white">
      <NewsHeader locale={locale} />
      <div className="mx-auto max-w-7xl px-4 pt-6 empty:hidden">
        <BannerPlace slot="top" locale={locale} />
      </div>
      <div className="mx-auto max-w-7xl px-4 pt-8">{children}</div>
      <NewsFooter locale={locale} />
    </div>
  );
}
