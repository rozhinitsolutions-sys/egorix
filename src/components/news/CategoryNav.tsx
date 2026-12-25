"use client";

import { usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import NewsLink from "./NewsLink";

export default function CategoryNav({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]" aria-label={label}>
      <ul className="flex min-w-max gap-5">
        {items.map((item) => {
          const active = pathname === item.href || (item.href !== "/news" && pathname.startsWith(`${item.href}/`));
          return (
            <li key={item.href}>
              <NewsLink
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block border-b-2 py-2 text-sm transition-colors",
                  active ? "border-red-800 font-semibold text-stone-950" : "border-transparent text-stone-700 hover:border-stone-400 hover:text-stone-950",
                )}
              >
                {item.label}
              </NewsLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
