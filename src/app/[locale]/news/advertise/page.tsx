import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BANNER_SLOTS, SLOT_IDS } from "@/lib/news/banners";
import { newsConfig } from "@/lib/news/config";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.ads" });
  return { title: t("title"), description: t("intro") };
}

export default async function AdvertisePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const contact = newsConfig.ads.contact;
  if (!contact) notFound();
  const t = await getTranslations({ locale, namespace: "News.ads" });
  const href = contact.startsWith("https://") ? contact : contact.includes("@") && !contact.startsWith("@") ? `mailto:${contact}` : null;
  return (
    <main className="max-w-3xl">
      <h1 className="text-3xl font-serif font-bold tracking-tight text-stone-950 md:text-4xl">{t("title")}</h1>
      <p className="mt-4 text-lg leading-relaxed text-stone-700">{t("intro")}</p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {SLOT_IDS.map((slot) => {
          const { width, height } = BANNER_SLOTS[slot];
          return (
            <li key={slot} className="rounded-sm border border-stone-200 bg-white p-5">
              <div className="flex max-h-32 w-full items-center justify-center rounded-sm border border-dashed border-stone-500 text-xs text-red-800" style={{ aspectRatio: `${width} / ${height}` }}>
                {width} × {height}
              </div>
              <h2 className="mt-3 font-semibold text-stone-950">{t(`slots.${slot}`)}</h2>
            </li>
          );
        })}
      </ul>
      <p className="mt-8 text-sm leading-relaxed text-stone-600">{t("rules")}</p>
      <p className="mt-6 text-lg text-stone-950">
        {t("contact")}:{" "}
        {href ? (
          <a href={href} className="text-red-800 hover:text-red-900">
            {contact}
          </a>
        ) : (
          contact
        )}
      </p>
    </main>
  );
}
