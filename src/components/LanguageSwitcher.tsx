"use client";

import { useLocale } from "next-intl";
import { useRouter, usePathname } from "@/i18n/routing";
import { startTransition } from "react";

export default function LanguageSwitcher() {
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();

    const onSelectChange = (nextLocale: string) => {
        startTransition(() => {
            router.replace(pathname, { locale: nextLocale });
        });
    };

    const languages = [
        { code: 'ru', label: 'RU' },
        { code: 'en', label: 'EN' },
        { code: 'kk', label: 'KZ' }
    ];

    return (
        <div className="absolute top-6 right-6 z-50 flex gap-4 backdrop-blur-md bg-white/5 px-4 py-2 rounded-full border border-white/10">
            {languages.map((lang) => (
                <button
                    key={lang.code}
                    onClick={() => onSelectChange(lang.code)}
                    className={`text-sm tracking-wide transition-colors duration-300 font-medium ${locale === lang.code ? "text-cyan-400" : "text-neutral-400 hover:text-white"
                        }`}
                >
                    {lang.label}
                </button>
            ))}
        </div>
    );
}
