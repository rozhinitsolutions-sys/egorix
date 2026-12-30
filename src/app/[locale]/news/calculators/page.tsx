import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import Calculators from "@/components/news/Calculators";
import { newsConfig } from "@/lib/news/config";
import { dayIn } from "@/lib/news/intl";
import { shareTags } from "@/lib/news/share-card";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.calc" });
  return { title: t("title"), description: t("intro"), ...shareTags(locale, "calculators", {}) };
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
        <Calculators builtOn={dayIn(newsConfig.timeZone)} timeZone={newsConfig.timeZone} />
      </NextIntlClientProvider>
    </main>
  );
}
