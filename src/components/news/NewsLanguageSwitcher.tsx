"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: "ru", label: "RU" },
  { code: "kk", label: "KZ" },
  { code: "en", label: "EN" },
] as const;

export default function NewsLanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  return (
    <div className="flex gap-1 rounded-sm border border-stone-200 bg-stone-100 p-1">
      {LANGUAGES.map((l) => (
        <Link
          key={l.code}
          href={pathname}
          locale={l.code}
          className={cn(
            "rounded-sm px-2.5 py-0.5 text-xs font-semibold transition-colors",
            locale === l.code ? "bg-stone-900 text-white" : "text-stone-600 hover:text-stone-950",
          )}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}
