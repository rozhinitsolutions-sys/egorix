import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import Calculators from "@/components/news/Calculators";
import { YEARS, type Year } from "@/lib/news/calculators";
import { shareTags } from "@/lib/news/share-card";
import { newsConfig } from "@/lib/news/config";

type Props = { params: Promise<{ locale: string }> };

// The preselected year follows the calendar.
export const revalidate = 3600;

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.calc" });
  return { title: t("title"), description: t("intro"), ...shareTags(locale, "calculators", {}) };
}

function currentYear(): Year {
  const now = Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: newsConfig.timeZone }).format(new Date()));
  const known = Object.keys(YEARS).map(Number) as Year[];
  return known.find((y) => y === now) ?? known[known.length - 1];
}

export default async function CalculatorsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.calc" });
  return (
    <main className="max-w-3xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("title")}</h1>
      <p className="mb-10 mt-3 text-lg leading-relaxed text-stone-700">{t("intro")}</p>
      <NextIntlClientProvider messages={{ News: { calc: (await getMessages()).News.calc } }}>
        <Calculators defaultYear={currentYear()} />
      </NextIntlClientProvider>
    </main>
  );
}
