import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import NewsLink from "@/components/news/NewsLink";
import ScamCheck from "@/components/news/ScamCheck";
import ShareButtons from "@/components/news/ShareButtons";
import { shareTags } from "@/lib/news/share-card";
import { absoluteUrl } from "@/lib/news/urls";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const SOURCES = [
  { key: "government", url: "https://www.gov.kz/situations/733/intro?lang=ru" },
  { key: "bank", url: "https://nationalbank.kz/file/download/120046" },
  { key: "cards", url: "https://www.gov.kz/memleket/entities/qriim/press/news/details/1068462?lang=ru" },
] as const;

const urlOf = (locale: string) => absoluteUrl(`/${locale}/news/scam-check`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.scam" });
  return {
    title: t("title"),
    description: t("intro"),
    alternates: { canonical: urlOf(locale) },
    ...shareTags(locale, "scam-check", { title: t("title"), description: t("intro"), url: urlOf(locale) }),
  };
}

export default async function ScamCheckPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News" });
  return (
    <main className="max-w-3xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("scam.title")}</h1>
      <p className="mb-8 mt-3 text-lg leading-relaxed text-stone-700">{t("scam.intro")}</p>
      <NextIntlClientProvider messages={{ News: { scam: (await getMessages()).News.scam } }}>
        <ScamCheck />
      </NextIntlClientProvider>

      <section className="mt-12 border-t-2 border-stone-900 pt-4">
        <h2 className="font-serif text-2xl font-bold text-stone-950">{t("scam.todo.title")}</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed text-stone-800 marker:text-stone-400">
          <li>{t("scam.todo.silent")}</li>
          <li>{t("scam.todo.call")}</li>
          <li>{t("scam.todo.warn")}</li>
        </ol>
        <ul className="mt-6 space-y-2">
          <li>
            <NewsLink href="/news/guides/pereveli-dengi-moshennikam" className="text-red-800 underline hover:text-red-900">
              {t("scam.paid")}
            </NewsLink>
          </li>
          <li>
            <NewsLink href="/news/guides/stop-kredit" className="text-red-800 underline hover:text-red-900">
              {t("scam.stopCredit")}
            </NewsLink>
          </li>
        </ul>
      </section>

      <section className="mt-10 border-t border-stone-300 pt-4 text-sm">
        <h2 className="font-bold text-stone-950">{t("sources")}</h2>
        <ul className="mt-2 space-y-1.5">
          {SOURCES.map((s) => (
            <li key={s.key}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-red-800 hover:text-red-900">
                {t(`scam.sources.${s.key}`)}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-stone-500">{t("scam.note")}</p>
      </section>
      <div className="mt-6">
        <ShareButtons url={urlOf(locale)} title={t("scam.title")} />
      </div>
    </main>
  );
}
