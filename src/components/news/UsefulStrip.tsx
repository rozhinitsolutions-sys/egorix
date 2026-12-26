import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";

const PAGES = [
  { key: "ai", href: "/news/ai" },
  { key: "radar", href: "/news/radar" },
  { key: "salary", href: "/news/calculators" },
  { key: "scam", href: "/news/scam-check" },
] as const;

/** The site's own tools under the main story: unlike the news, they are as useful tomorrow. */
export default async function UsefulStrip({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "News.useful" });
  return (
    <nav aria-label={t("title")} className="grid divide-y divide-stone-300 border-y border-stone-300 sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0 xl:grid-cols-4">
      {PAGES.map(({ key, href }) => (
        <Link key={key} href={href} className="group py-3">
          <span className="block font-serif text-lg font-bold leading-snug text-stone-950 group-hover:text-red-800">{t(`${key}.title`)}</span>
          <span className="mt-0.5 block text-sm text-stone-600">{t(`${key}.text`)}</span>
        </Link>
      ))}
    </nav>
  );
}
