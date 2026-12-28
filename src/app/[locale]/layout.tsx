import type { Metadata } from "next";
import { Inter, Outfit, Source_Serif_4 } from "next/font/google";
import "../globals.css";
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const serif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin", "cyrillic"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Egorix Studio | Technological Boutique",
  description: "We build high-load systems and websites on Next.js. Fast. Technological. No BS.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Texts of single pages: server pages need no copy in the browser, and the interactive ones pass their own. */
const PAGE_TEXTS = new Set(["about", "ads", "ai", "calc", "guides", "radar", "scam", "search", "telegram", "topics", "useful", "widgets", "work"]);

export default async function RootLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Ensure that the incoming `locale` is valid
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const all = await getMessages();
  const messages = { ...all, News: Object.fromEntries(Object.entries(all.News).filter(([key]) => !PAGE_TEXTS.has(key))) };

  return (
    <html lang={locale}>
      <body
        className={`${inter.variable} ${outfit.variable} ${serif.variable} antialiased bg-black text-white font-sans selection:bg-cyan-500 selection:text-black overflow-x-hidden`}
      >
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
