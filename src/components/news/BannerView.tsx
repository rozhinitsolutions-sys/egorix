"use client";

import { useEffect, useRef, useState } from "react";
import { dayIn } from "@/lib/news/intl";
import { coversDay, type Banner } from "@/lib/news/types";

type BannerData = Pick<Banner, "id" | "link" | "imageUrl" | "advertiser" | "startsOn" | "endsOn">;
type Props = { banners: BannerData[]; label: string; width: number; height: number; timeZone: string };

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
export default function BannerView({ banners, label, width, height, timeZone }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  // Chosen in the browser: the page is the same for everyone and may be from yesterday.
  // undefined until then, null when none of the banners runs today.
  const [banner, setBanner] = useState<BannerData | null>();
  useEffect(() => {
    const today = dayIn(timeZone);
    const running = banners.filter((b) => coversDay(b, today));
    const timer = setTimeout(() => setBanner(running[Math.floor(Math.random() * running.length)] ?? null), 0);
    return () => clearTimeout(timer);
  }, [banners, timeZone]);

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

  if (banner === null) return null;
  return (
    <aside aria-label={label}>
      <p className="mb-1 text-[11px] text-stone-500">
        {label}
        {banner && ` · ${banner.advertiser}`}
      </p>
      <div className="overflow-hidden rounded-sm bg-white" style={{ aspectRatio: `${width} / ${height}` }}>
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
