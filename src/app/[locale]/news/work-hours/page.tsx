import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ShareButtons from "@/components/news/ShareButtons";
import WorkHours from "@/components/news/WorkHours";
import { routing } from "@/i18n/routing";
import { formatNumber } from "@/lib/news/intl";
import { absoluteUrl } from "@/lib/news/urls";
import { getRates } from "@/lib/news/widgets/currency";
import { shareTags } from "@/lib/news/share-card";
import { WORK_HOURS_UPDATED, WORK_SOURCES, workRows } from "@/lib/news/work-hours";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const urlOf = (locale: string) => absoluteUrl(`/${locale}/news/work-hours`);

/** The two figures of the headline, from the same table readers see. */
function phone() {
  const row = workRows(undefined).find((r) => r.id === "iphone")!;
  return { kz: Math.round(row.kzHours), us: Math.round(row.usHours!) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.work" });
  const title = t("title");
  const description = t("lead", phone());
  return {
    title,
    description,
    alternates: { canonical: urlOf(locale), languages: Object.fromEntries(routing.locales.map((l) => [l, urlOf(l)])) },
    ...shareTags(locale, "work-hours", { title, description, url: urlOf(locale) }),
  };
}

export default async function WorkHoursPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.work" });
  // Rates of the last day will do. When there are none, asking for fresher ones brings the page back in an hour.
  const rates = (await getRates(86400)) ?? (await getRates());
  const usd = rates?.base === "KZT" ? rates.rates.find((r) => r.code === "USD") : undefined;
  const rate = usd && usd.value / usd.nominal;
  const updated = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(WORK_HOURS_UPDATED));
  const labels = {
    pay: t("pay"), payHint: t("payHint"), kz: t("kz"), us: t("us"), you: t("you"),
    perMonth: t("perMonth"), noUs: t("noUs"), hours: t("hours"), minutes: t("minutes"),
  };
  return (
    <main className="max-w-4xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-stone-700">{t("lead", phone())}</p>
      <p className="mb-8 mt-2 text-sm text-stone-500">{t("updated", { date: updated })}</p>
      <WorkHours rows={workRows(rate)} labels={labels} locale={locale} />
      <section className="mt-8 border-t-2 border-stone-900 pt-3 text-sm leading-relaxed text-stone-700">
        <h2 className="mb-2 font-bold text-stone-950">{t("method")}</h2>
        <p>{t("methodText")}</p>
        {rate && <p className="mt-2">{t("rate", { rate: formatNumber(rate, locale) })}</p>}
        <p className="mt-2">{t("cite")}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-stone-500">
          {WORK_SOURCES.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener" className="underline hover:text-stone-950">
              {s.name}
            </a>
          ))}
        </p>
      </section>
      <div className="mt-6">
        <ShareButtons url={urlOf(locale)} title={t("lead", phone())} />
      </div>
    </main>
  );
}
