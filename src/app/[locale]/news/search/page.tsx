import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ArticleCard from "@/components/news/ArticleCard";
import NewsLink from "@/components/news/NewsLink";
import { contentLocaleFor } from "@/lib/news/config";
import { best, MAX_QUERY, queryStems, SEARCH_DOCS, type SearchDoc } from "@/lib/news/search";
import { getStore } from "@/lib/news/store";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string | string[] }> };

const EXAMPLES = ["договор", "видео", "зарплата", "мошенники", "Starlink"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "News.search" });
  return { title: t("title"), robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "News" });
  const raw = (await searchParams).q;
  const query = ((Array.isArray(raw) ? raw[0] : raw) ?? "").trim().slice(0, MAX_QUERY);
  const stems = queryStems(query);
  const pages: SearchDoc[] = [
    { kind: "page", title: t("ai.title"), text: t("ai.intro"), href: "/news/ai", more: "ИИ нейросеть" },
    { kind: "page", title: t("ai.free.title"), text: t("ai.free.intro"), href: "/news/ai/free", more: "нейросеть" },
    { kind: "page", title: t("ai.sites.title"), text: t("ai.sites.intro"), href: "/news/ai/sites" },
    { kind: "page", title: t("calc.title"), text: t("calc.intro"), href: "/news/calculators" },
    { kind: "page", title: t("scam.title"), text: t("scam.intro"), href: "/news/scam-check" },
    { kind: "page", title: t("work.title"), text: t("useful.work.text"), href: "/news/work-hours", more: "зарплата цена" },
    { kind: "page", title: t("radar.title"), text: t("radar.intro"), href: "/news/radar" },
  ];
  const docs = best([...pages, ...SEARCH_DOCS], stems, (d) => ({ title: d.title, text: `${d.text} ${d.more ?? ""}` }), 12);
  const found = stems.length ? await getStore().searchArticles(stems, contentLocaleFor(locale), 100) : [];
  const articles = best(found, stems, (a) => ({ title: a.title, text: a.lead }), 20);
  return (
    <main className="max-w-3xl">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950 md:text-4xl">{t("search.title")}</h1>
      <form role="search" className="mt-5 flex gap-2">
        <input
          type="search"
          name="q"
          key={query}
          defaultValue={query}
          maxLength={MAX_QUERY}
          autoFocus={!query}
          aria-label={t("search.title")}
          placeholder={t("search.placeholder")}
          className="min-w-0 flex-1 rounded-sm border border-stone-400 bg-white px-4 py-3 text-base text-stone-950 outline-none focus:border-stone-950"
        />
        <button className="rounded-sm bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800">{t("search.button")}</button>
      </form>
      {docs.length + articles.length === 0 && (
        <div className="mt-6">
          {query && <p className="text-lg text-stone-900">{t("search.nothing", { query })}</p>}
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-stone-600">
            {t("search.try")}
            {EXAMPLES.map((e) => (
              <NewsLink key={e} href={`/news/search?q=${encodeURIComponent(e)}`} className="text-red-800 hover:text-red-900">
                {e}
              </NewsLink>
            ))}
          </p>
        </div>
      )}
      {docs.length > 0 && (
        <section className="mt-10">
          <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("search.useful")}</h2>
          <ul className="divide-y divide-stone-200">
            {docs.map((d) => (
              <li key={`${d.kind} ${d.title}`} className="py-4">
                <p className="text-xs text-stone-500">{t(`search.kinds.${d.kind}`)}</p>
                <NewsLink href={d.href} className="font-serif text-xl font-bold leading-snug text-stone-950 hover:text-red-800">
                  {d.title}
                </NewsLink>
                <p className="mt-1 line-clamp-2 leading-relaxed text-stone-700">{d.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {articles.length > 0 && (
        <section className="mt-10">
          <h2 className="border-t-2 border-stone-900 pt-3 text-sm font-bold text-stone-950">{t("search.news")}</h2>
          <div className="mt-5 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {articles.map((a) => (
              <ArticleCard key={a.id} article={a} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
