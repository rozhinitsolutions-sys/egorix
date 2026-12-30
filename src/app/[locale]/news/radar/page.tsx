import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import NewsLink from "@/components/news/NewsLink";
import ShareButtons from "@/components/news/ShareButtons";
import { RADAR, RADAR_CHECKED, STAGES } from "@/lib/news/radar";
import { shareTags } from "@/lib/news/share-card";
import { absoluteUrl } from "@/lib/news/urls";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const URL_RU = "/ru/news/radar";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.radar" });
  // The radar exists in Russian only, whatever the language of the menu.
  return { title: t("title"), description: t("intro"), alternates: { canonical: absoluteUrl(URL_RU) }, ...shareTags("ru", "radar", { url: absoluteUrl(URL_RU) }) };
}

export default async function RadarPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News" });
  const checked = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(RADAR_CHECKED));
  return (
    <main className="max-w-4xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("radar.title")}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-stone-700">{t("radar.intro")}</p>
      <p className="mt-2 text-sm text-stone-500">{t("radar.updated", { date: checked })}</p>
      {locale !== "ru" && <p className="mt-4 rounded-sm border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">{t("radar.language")}</p>}
      {STAGES.map((stage) => (
        <section key={stage} className="mt-10">
          <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t(`radar.stages.${stage}`)}</h2>
          <ul lang="ru" className="divide-y divide-stone-200">
            {RADAR.filter((r) => r.stage === stage).map((r) => (
              <li key={r.name} id={`r${RADAR.indexOf(r)}`} className="grid scroll-mt-40 gap-x-8 gap-y-2 py-6 md:grid-cols-[13rem_1fr]">
                <p className="font-semibold leading-snug text-red-800">{r.when}</p>
                <div>
                  <h3 className="font-serif text-2xl font-bold leading-snug text-stone-950">{r.name}</h3>
                  <p className="mt-2 leading-relaxed text-stone-700">{r.now}</p>
                  <p className="mt-2 leading-relaxed text-stone-900">
                    <b>Важно знать.</b> {r.use}
                  </p>
                  <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
                    <NewsLink href={`/news/topic/${r.topic}`} className="text-red-800 hover:text-red-900">
                      {t(`topics.names.${r.topic}`)}
                    </NewsLink>
                    {r.sources.map((s) => (
                      <a key={s.url} href={s.url} target="_blank" rel="noopener" className="underline hover:text-stone-950">
                        {s.name}
                      </a>
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-6 text-xs leading-relaxed text-stone-500">{t("radar.note")}</p>
      <div className="mt-6">
        <ShareButtons url={absoluteUrl(URL_RU)} title={t("radar.title")} />
      </div>
    </main>
  );
}
