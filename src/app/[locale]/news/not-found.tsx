import { getTranslations } from "next-intl/server";
import NewsLink from "@/components/news/NewsLink";

export default async function NewsNotFound() {
  const t = await getTranslations("News.notFound");
  return (
    <main className="mx-auto max-w-lg py-16 text-center">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950">{t("title")}</h1>
      <p className="mt-3 text-lg leading-relaxed text-stone-600">{t("text")}</p>
      <NewsLink href="/news" className="mt-8 inline-block rounded-sm bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800">
        {t("home")}
      </NewsLink>
    </main>
  );
}
