import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import BannerPlace from "@/components/news/BannerPlace";
import NewsFooter from "@/components/news/NewsFooter";
import NewsHeader from "@/components/news/NewsHeader";
import { newsConfig } from "@/lib/news/config";
import type ru from "@/messages/ru.json";

/*
 * Public pages are kept ready for every reader. Each exports an empty generateStaticParams,
 * which means: build the page on its first visit, not during the build, so that a build needs
 * no database. The editor's pages export none and are made anew for every request.
 *
 * A change made on the site refreshes the pages at once (lib/news/refresh.ts). A day is the
 * limit for the rest: related and most discussed articles, comment counts in the lists.
 */
export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News" });
  return {
    metadataBase: new URL(newsConfig.siteUrl),
    title: { default: `${newsConfig.siteName} — ${t("latest")}`, template: `%s — ${newsConfig.siteName}` },
    description: t("tagline"),
    alternates: { types: { "application/rss+xml": `${newsConfig.siteUrl}/rss.xml` } },
    openGraph: { siteName: newsConfig.siteName, type: "website", locale },
  };
}

export default async function NewsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Only the texts that components in the browser use: they travel with every page.
  const { share, copyLink, copied, comments, video, widgets, error } = ((await getMessages()) as typeof ru).News;
  return (
    <NextIntlClientProvider messages={{ News: { share, copyLink, copied, comments, video, widgets, error } }}>
      <div className="min-h-screen bg-white text-stone-900 [color-scheme:light] selection:bg-stone-900 selection:text-white">
        <NewsHeader locale={locale} />
        <div className="mx-auto max-w-7xl px-4 pt-6 empty:hidden">
          <BannerPlace slot="top" locale={locale} />
        </div>
        <div className="mx-auto max-w-7xl px-4 pt-8">{children}</div>
        <NewsFooter locale={locale} />
      </div>
    </NextIntlClientProvider>
  );
}
