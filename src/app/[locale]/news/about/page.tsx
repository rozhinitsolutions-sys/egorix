import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => [];

const PARAGRAPHS = ["p1", "p2", "p3", "p4", "p5", "p6"] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.about" });
  return { title: t("title"), description: t("p1") };
}

/** The newsroom's rules, the use of AI among them. */
export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News.about" });
  return (
    <main className="max-w-2xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("title")}</h1>
      <div className="mt-6 space-y-5 font-serif text-lg leading-8 text-stone-900">
        {PARAGRAPHS.map((p) => (
          <p key={p}>{t(p)}</p>
        ))}
      </div>
    </main>
  );
}
