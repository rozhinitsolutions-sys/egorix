import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BANNER_SLOTS, SLOT_IDS } from "@/lib/news/banners";
import { newsConfig } from "@/lib/news/config";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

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
      <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">{t("title")}</h1>
      <p className="mt-4 text-lg leading-relaxed text-neutral-300">{t("intro")}</p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {SLOT_IDS.map((slot) => {
          const { width, height } = BANNER_SLOTS[slot];
          return (
            <li key={slot} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex max-h-32 w-full items-center justify-center rounded-lg border border-dashed border-cyan-400/40 text-xs text-cyan-200" style={{ aspectRatio: `${width} / ${height}` }}>
                {width} × {height}
              </div>
              <h2 className="mt-3 font-semibold text-white">{t(`slots.${slot}`)}</h2>
            </li>
          );
        })}
      </ul>
      <p className="mt-8 text-sm leading-relaxed text-neutral-400">{t("rules")}</p>
      <p className="mt-6 text-lg text-white">
        {t("contact")}:{" "}
        {href ? (
          <a href={href} className="text-cyan-400 hover:text-cyan-300">
            {contact}
          </a>
        ) : (
          contact
        )}
      </p>
    </main>
  );
}
