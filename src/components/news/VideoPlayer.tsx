"use client";

import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { ArticleVideo } from "@/lib/news/types";

/** Loads YouTube only after a click: pages stay fast and readers are not tracked before that. */
export default function VideoPlayer({ video }: { video: ArticleVideo }) {
  const t = useTranslations("News.video");
  const [playing, setPlaying] = useState(false);
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-sm border border-stone-200 bg-black">
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} aria-label={`${t("play")}: ${video.title}`} className="group absolute inset-0 h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />
            <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-sm bg-stone-900 text-white shadow-lg transition group-hover:scale-110">
              <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden />
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-sm leading-snug text-stone-700">
        <span className="line-clamp-2">{video.title}</span>
        <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener" className="text-xs text-stone-500 hover:text-stone-950">
          {video.channel} · YouTube
        </a>
      </figcaption>
    </figure>
  );
}
