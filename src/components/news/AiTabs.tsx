import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import NewsLink from "./NewsLink";

const TABS = [
  { key: "pick", href: "/news/ai" },
  { key: "free", href: "/news/ai/free" },
  { key: "sites", href: "/news/ai/sites" },
] as const;

export default async function AiTabs({ locale, current }: { locale: string; current: (typeof TABS)[number]["key"] }) {
  const t = await getTranslations({ locale, namespace: "News.ai" });
  return (
    <nav aria-label={t("nav")} className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {TABS.map(({ key, href }) => (
        <NewsLink
          key={key}
          href={href}
          aria-current={key === current ? "page" : undefined}
          className={cn("border-b-2 pb-1", key === current ? "border-red-800 font-semibold text-stone-950" : "border-transparent text-stone-600 hover:text-stone-950")}
        >
          {t(`tabs.${key}`)}
        </NewsLink>
      ))}
    </nav>
  );
}
