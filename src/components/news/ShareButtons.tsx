"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

export default function ShareButtons({ url, title }: { url: string; title: string }) {
  const t = useTranslations("News");
  const [copied, setCopied] = useState(false);
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const btn = "rounded-sm border border-stone-200 px-3.5 py-1.5 text-sm text-stone-700 transition hover:border-stone-500 hover:text-stone-950";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-stone-500">{t("share")}:</span>
      <a className={btn} href={`https://t.me/share/url?url=${encoded}&text=${text}`} target="_blank" rel="noopener noreferrer">
        Telegram
      </a>
      <a className={btn} href={`https://wa.me/?text=${text}%20${encoded}`} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <button
        type="button"
        className={btn}
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? t("copied") : t("copyLink")}
      </button>
    </div>
  );
}
