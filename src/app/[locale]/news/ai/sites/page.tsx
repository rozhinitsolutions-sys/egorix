import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import AiTabs from "@/components/news/AiTabs";
import ShareButtons from "@/components/news/ShareButtons";
import { AI_SITE_GROUPS } from "@/lib/news/ai-sites";
import { shareTags } from "@/lib/news/share-card";
import { absoluteUrl } from "@/lib/news/urls";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const URL_RU = "/ru/news/ai/sites";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.ai" });
  return { title: t("sites.title"), description: t("sites.intro"), alternates: { canonical: absoluteUrl(URL_RU) }, ...shareTags("ru", "ai-sites", { url: absoluteUrl(URL_RU) }) };
}

export default async function AiSitesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.ai" });
  return (
    <main className="max-w-4xl">
      <AiTabs locale={locale} current="sites" />
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("sites.title")}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-stone-700">{t("sites.intro")}</p>
      {locale !== "ru" && <p className="mt-4 rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">{t("language")}</p>}
      <div lang="ru">
        {AI_SITE_GROUPS.map((group) => (
          <section key={group.id} className="mt-10">
            <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{group.title}</h2>
            <ul className="divide-y divide-stone-200">
              {group.sites.map((site) => (
                <li key={site.url} className="grid gap-x-8 gap-y-1 py-5 md:grid-cols-[13rem_1fr]">
                  <h3 className="font-serif text-xl font-bold leading-snug">
                    <a href={site.url} target="_blank" rel="noopener" className="text-stone-950 hover:text-red-800">
                      {site.name} ↗
                    </a>
                  </h3>
                  <div className="leading-relaxed text-stone-700">
                    <p className="text-stone-900">{site.what}</p>
                    <p className="mt-1 text-sm text-stone-600">{site.tip}.</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="mt-6 max-w-2xl leading-relaxed text-stone-700">
          Не читаете по-английски? В Chrome нажмите на странице правой кнопкой и выберите «Перевести на русский». На телефоне такой же пункт есть в меню браузера.
        </p>
      </div>
      <div className="mt-6">
        <ShareButtons url={absoluteUrl(URL_RU)} title={t("sites.title")} />
      </div>
    </main>
  );
}
