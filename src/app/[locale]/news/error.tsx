"use client";

import { useTranslations } from "next-intl";

/** A page that could not be built and has no ready copy to show instead, as when the database does not answer. */
export default function NewsError() {
  const t = useTranslations("News.error");
  return (
    <main className="mx-auto max-w-lg py-16 text-center">
      <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-950">{t("title")}</h1>
      <p className="mt-3 text-lg leading-relaxed text-stone-600">{t("text")}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-8 rounded-sm bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800"
      >
        {t("retry")}
      </button>
    </main>
  );
}
