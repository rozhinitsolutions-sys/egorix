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
    <div className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
      {LANGUAGES.map((l) => (
        <Link
          key={l.code}
          href={pathname}
          locale={l.code}
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
            locale === l.code ? "bg-white text-black" : "text-neutral-400 hover:text-white",
          )}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}
