import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import AiTabs from "@/components/news/AiTabs";
import NewsLink from "@/components/news/NewsLink";
import ShareButtons from "@/components/news/ShareButtons";
import { AI_KINDS, AI_TOOLS, AI_TOOLS_UPDATED } from "@/lib/news/ai-tools";
import { shareTags } from "@/lib/news/share-card";
import { absoluteUrl } from "@/lib/news/urls";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const URL_RU = "/ru/news/ai/free";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.ai" });
  return { title: t("free.title"), description: t("free.intro"), alternates: { canonical: absoluteUrl(URL_RU) }, ...shareTags("ru", "ai-free", { url: absoluteUrl(URL_RU) }) };
}

/** The same services as in the main list, by what they give without paying and what the catch is. */
export default async function FreeAiPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.ai" });
  const updated = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(AI_TOOLS_UPDATED));
  return (
    <main className="max-w-4xl">
      <AiTabs locale={locale} current="free" />
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("free.title")}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-stone-700">{t("free.intro")}</p>
      {locale !== "ru" && <p className="mt-4 rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">{t("language")}</p>}
      <p className="mt-2 text-sm text-stone-500">{t("updated", { date: updated })}</p>
      {AI_KINDS.map((kind) => (
        <section key={kind.id} className="mt-10">
          <h2 lang="ru" className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{kind.title}</h2>
          <ul lang="ru" className="divide-y divide-stone-200">
            {AI_TOOLS.filter((tool) => tool.kind === kind.id).map((tool) => (
              <li key={tool.id} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[13rem_1fr]">
                <div>
                  <h3 className="font-serif text-xl font-bold leading-snug text-stone-950">{tool.name}</h3>
                  <a href={tool.url} target="_blank" rel="noopener" className="mt-1 inline-block text-sm font-semibold text-red-800 hover:text-red-900">
                    {t("open")} ↗
                  </a>
                </div>
                <div className="leading-relaxed text-stone-700">
                  <p className="text-stone-900">{tool.what}</p>
                  <p className="mt-1"><b className="text-stone-950">Бесплатно.</b> {tool.free}</p>
                  <p className="mt-1"><b className="text-stone-950">Учтите.</b> {tool.bad[0]}.</p>
                  <NewsLink href={`/news/ai#tool-${tool.id}`} className="mt-1 inline-block text-sm text-stone-500 underline hover:text-stone-950">
                    Подробнее и источники
                  </NewsLink>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-8 text-xs leading-relaxed text-stone-500">{t("note")}</p>
      <div className="mt-6">
        <ShareButtons url={absoluteUrl(URL_RU)} title={t("free.title")} />
      </div>
    </main>
  );
}
