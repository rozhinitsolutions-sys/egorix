"use client";

import { ChevronDown } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string };

export default function CategoryNav({ items, more, moreLabel }: { items: Item[]; more: Item[]; moreLabel: string }) {
  const pathname = usePathname();
  const isActive = (item: Item) => pathname === item.href || ((item.href === "/news/guides" || item.href === "/news/ai") && pathname.startsWith(`${item.href}/`));
  const tab = (active: boolean) =>
    cn(
      "block border-b-2 py-2 text-sm transition-colors",
      active ? "border-red-800 font-semibold text-stone-950" : "border-transparent text-stone-700 hover:border-stone-400 hover:text-stone-950",
    );
  return (
    <nav className="flex items-end gap-4" aria-label="Categories">
      <ul className="-ml-4 flex min-w-0 gap-4 overflow-x-auto pl-4 [scrollbar-width:none]">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link href={item.href} aria-current={isActive(item) ? "page" : undefined} className={tab(isActive(item))}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      {/* The key closes the list after a move to another page. */}
      <details
        key={pathname}
        className="group relative shrink-0"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
        }}
      >
        <summary className={cn(tab(more.some(isActive)), "flex cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden")}>
          {moreLabel}
          <ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="absolute right-0 top-full z-50 w-52 border border-stone-900 bg-white py-2">
          {more.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                // Safari does not focus a link on click, and the list would close before the click counts.
                onMouseDown={(e) => e.preventDefault()}
                aria-current={isActive(item) ? "page" : undefined}
                className={cn("block px-4 py-2 text-sm hover:bg-stone-100", isActive(item) ? "font-semibold text-red-800" : "text-stone-800")}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
