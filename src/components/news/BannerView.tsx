"use client";

import { useEffect, useRef, useState } from "react";

export type BannerData = { id: string; link: string; imageUrl: string; advertiser: string };

function count(id: string, event: "view" | "click") {
  // The editor looking at the admin page is not an audience.
  if (window.location.pathname.includes("/news/admin")) return;
  void fetch("/api/partner", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, event }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Shows one of the banners at random and counts a view once half of it was on screen for a second. */
export default function BannerView({ banners, label, width, height }: { banners: BannerData[]; label: string; width: number; height: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  // Chosen in the browser: the page itself is cached and the same for everyone.
  const [banner, setBanner] = useState<BannerData | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setBanner(banners[Math.floor(Math.random() * banners.length)] ?? null), 0);
    return () => clearTimeout(timer);
  }, [banners]);

  const id = banner?.id;
  useEffect(() => {
    const element = ref.current;
    if (!id || !element) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry.isIntersecting) return;
        timer = setTimeout(() => {
          observer.disconnect();
          count(id, "view");
        }, 1000);
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [id]);

  return (
    <aside aria-label={label}>
      <p className="mb-1 text-[11px] text-neutral-500">
        {label}
        {banner && ` · ${banner.advertiser}`}
      </p>
      <div className="overflow-hidden rounded-xl bg-white/[0.03]" style={{ aspectRatio: `${width} / ${height}` }}>
        {banner && (
          <a ref={ref} href={banner.link} target="_blank" rel="sponsored noopener" onClick={() => count(banner.id, "click")} className="block h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={banner.imageUrl} alt={banner.advertiser} width={width} height={height} className="h-full w-full object-cover" />
          </a>
        )}
      </div>
    </aside>
  );
}
