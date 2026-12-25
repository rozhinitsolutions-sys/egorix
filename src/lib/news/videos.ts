import { XMLParser } from "fast-xml-parser";
import { newsConfig } from "./config";
import { isSameStory, titleTokens } from "./text";
import type { Article, ArticleVideo } from "./types";

export type Video = ArticleVideo & { publishedAt: string };

/**
 * Official YouTube channels, read through YouTube's public feeds (no key).
 * `name` guards against a wrong id: a channel that calls itself something else
 * is not shown.
 */
const CHANNELS: { id: string; name: RegExp }[] = [
  { id: "UCXoAjrdHFa2hEL3Ug8REC1w", name: /^DW/ },
  { id: "UCFzJjgVicCtFxJ5B0P_ei8A", name: /^Euronews/i },
  { id: "UC8zQiuT0m1TELequJ3sp5_g", name: /^BBC/ },
  { id: "UCLA_DiR1FfKNvjuUpBHmylQ", name: /^NASA/ },
  { id: "UCIBaDdAbGlFDeS33shmlD0A", name: /^European Space Agency/ },
  { id: "UCddiUEpeqJcYeBxX1IVBKvQ", name: /^The Verge/ },
];

const PER_CHANNEL = 4;

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", parseTagValue: false, isArray: (n) => n === "entry" });

type Entry = { "yt:videoId"?: string; title?: string; published?: string; link?: { "@_href"?: string } };

/** Videos of one channel feed; Shorts are left out, they do not fit a wide player. */
export function parseChannel(xml: string, expected: RegExp): Video[] {
  const feed = (parser.parse(xml) as { feed?: { title?: string; entry?: Entry[] } }).feed;
  const channel = String(feed?.title ?? "").trim();
  if (!expected.test(channel)) throw new Error(`unexpected channel "${channel}"`);
  return (feed?.entry ?? []).flatMap((e) => {
    const id = e["yt:videoId"] ?? "";
    if (!isVideoId(id) || !e.title || !e.published || e.link?.["@_href"]?.includes("/shorts/")) return [];
    return [{ id, title: String(e.title), channel, publishedAt: e.published }];
  });
}

/** A failed feed is left alone for this long: Next.js caches only good answers and would ask again on every page. */
const PAUSE_MS = 30 * 60_000;
const lastSeen = new Map<string, { videos: Video[]; pausedUntil: number }>();

/** Fresh videos of one channel. While its feed fails, the ones seen before stay on the page. */
async function channelVideos({ id, name }: (typeof CHANNELS)[number]): Promise<Video[]> {
  const last = lastSeen.get(id);
  if (last && Date.now() < last.pausedUntil) return last.videos;
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const videos = parseChannel(await res.text(), name).slice(0, PER_CHANNEL);
    lastSeen.set(id, { videos, pausedUntil: 0 });
    return videos;
  } catch (err) {
    console.error(`videos ${id}: ${err instanceof Error ? err.message : String(err)}`);
    const videos = last?.videos ?? [];
    lastSeen.set(id, { videos, pausedUntil: Date.now() + PAUSE_MS });
    return videos;
  }
}

/** Fresh videos of all channels, newest first. */
export async function getVideos(): Promise<Video[]> {
  if (!newsConfig.videos.enabled) return [];
  const lists = await Promise.all(CHANNELS.map(channelVideos));
  return lists.flat().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function isVideoId(value: string): boolean {
  return /^[\w-]{11}$/.test(value);
}

/** The video id from any usual form of a YouTube link, or null. */
export function videoIdFrom(link: string): string | null {
  try {
    const url = new URL(link.trim());
    const host = url.hostname.replace(/^(www|m)\./, "");
    const id =
      host === "youtu.be" ? url.pathname.slice(1)
      : host === "youtube.com" || host === "youtube-nocookie.com" ? (url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)/)?.[1] ?? "")
      : "";
    return isVideoId(id) ? id : null;
  } catch {
    return null;
  }
}

/** An official video about the very same event, or null. A video on a similar topic would mislead. */
export async function videoFor(article: Article): Promise<ArticleVideo | null> {
  const tokens = article.storyKey.split(" ").filter(Boolean);
  const own = titleTokens(article.title);
  const match = (await getVideos()).find((v) => {
    const words = titleTokens(v.title);
    return isSameStory(words, tokens) || isSameStory(words, own);
  });
  return match ? { id: match.id, title: match.title, channel: match.channel } : null;
}
