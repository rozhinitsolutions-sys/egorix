import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import NewsLink from "@/components/news/NewsLink";
import ShareButtons from "@/components/news/ShareButtons";
import { routing } from "@/i18n/routing";
import { newsConfig } from "@/lib/news/config";
import { findGuide, GUIDES, guideBlocks } from "@/lib/news/guides";
import { shareTags } from "@/lib/news/share-card";
import { absoluteUrl } from "@/lib/news/urls";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => GUIDES.map((g) => ({ locale, slug: g.slug })));
}

const urlOf = (slug: string) => absoluteUrl(`/ru/news/guides/${slug}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = findGuide((await params).slug);
  if (!guide) return {};
  const url = urlOf(guide.slug);
  return {
    title: guide.title,
    description: guide.lead,
    alternates: { canonical: url },
    ...shareTags("ru", `guides/${guide.slug}`, { type: "article", title: guide.title, description: guide.lead, url, modifiedTime: guide.checked }),
  };
}

export default async function GuidePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const guide = findGuide(slug);
  if (!guide) notFound();
  const t = await getTranslations({ locale, namespace: "News" });
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(guide.checked));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.lead,
    dateModified: guide.checked,
    inLanguage: "ru",
    mainEntityOfPage: urlOf(guide.slug),
    publisher: { "@type": "Organization", name: newsConfig.siteName },
  };
  return (
    <main className="max-w-2xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <NewsLink href="/news/guides" className="text-sm text-red-800 hover:text-red-900">
        {t("guides.back")}
      </NewsLink>
      <article lang="ru" className="mt-4">
        <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-stone-950 md:text-4xl">{guide.title}</h1>
        <p className="mt-4 text-xl leading-relaxed text-stone-700">{guide.lead}</p>
        <p className="mt-3 text-sm text-stone-500">{t("guides.checked", { date })}</p>
        <div className="mt-8 space-y-5 font-serif text-lg leading-8 text-stone-900">
          {guideBlocks(guide.body).map((b, i) => {
            if (b.kind === "heading") return <h2 key={i} className="pt-3 text-2xl font-bold text-stone-950">{b.text}</h2>;
            if ("text" in b) return <p key={i}>{b.text}</p>;
            const List = b.kind === "ordered" ? "ol" : "ul";
            return (
              <List key={i} className={`space-y-2 pl-6 ${b.kind === "ordered" ? "list-decimal" : "list-disc"} marker:text-stone-400`}>
                {b.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </List>
            );
          })}
        </div>
      </article>
      {guide.tool && (
        <NewsLink href={guide.tool === "scam-check" ? "/news/scam-check" : `/news/calculators#${guide.tool}`} className="mt-8 inline-block rounded-sm bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800">
          {t(guide.tool === "scam-check" ? "scam.nav" : "guides.calculate")}
        </NewsLink>
      )}
      <section className="mt-10 border-t border-stone-300 pt-4 text-sm">
        <h2 className="font-bold text-stone-950">{t("sources")}</h2>
        <ul className="mt-2 space-y-1.5">
          {guide.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-red-800 hover:text-red-900">
                {s.name}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-stone-500">{t("guides.note")}</p>
      </section>
      <div className="mt-6">
        <ShareButtons url={urlOf(guide.slug)} title={guide.title} />
      </div>
    </main>
  );
}
