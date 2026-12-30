import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NewsLink from "@/components/news/NewsLink";
import { GUIDES } from "@/lib/news/guides";
import { shareTags } from "@/lib/news/share-card";
import { absoluteUrl } from "@/lib/news/urls";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.guides" });
  // The guides exist in Russian only, whatever the language of the menu.
  return { title: t("title"), description: t("intro"), alternates: { canonical: absoluteUrl("/ru/news/guides") }, ...shareTags("ru", "guides", { url: absoluteUrl("/ru/news/guides") }) };
}

export default async function GuidesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News" });
  return (
    <main className="max-w-3xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("guides.title")}</h1>
      <p className="mt-3 text-lg leading-relaxed text-stone-700">{t("guides.intro")}</p>
      {locale !== "ru" && <p className="mt-4 rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">{t("guides.language")}</p>}
      <ul lang="ru" className="mt-8 divide-y divide-stone-200 border-t-2 border-stone-900">
        {GUIDES.map((g) => (
          <li key={g.slug} className="py-5">
            <NewsLink href={`/news/guides/${g.slug}`} className="group block">
              <h2 className="font-serif text-xl font-bold leading-snug text-stone-950 group-hover:text-red-800">{g.title}</h2>
              <p className="mt-1.5 leading-relaxed text-stone-600">{g.lead}</p>
            </NewsLink>
          </li>
        ))}
      </ul>
    </main>
  );
}
