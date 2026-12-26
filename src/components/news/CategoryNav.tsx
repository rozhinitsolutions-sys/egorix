"use client";

import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export default function CategoryNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]" aria-label="Categories">
      <ul className="flex min-w-max gap-3.5">
        {items.map((item) => {
          const active = pathname === item.href || (item.href === "/news/guides" && pathname.startsWith("/news/guides/"));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block border-b-2 py-2 text-sm transition-colors",
                  active ? "border-red-800 font-semibold text-stone-950" : "border-transparent text-stone-700 hover:border-stone-400 hover:text-stone-950",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
