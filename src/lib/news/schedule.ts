import { newsConfig } from "./config";
import { publishArticle } from "./publish";
import { getStore } from "./store";
import type { Article } from "./types";

const MINUTE = 60_000;
/** After an outage the backlog comes out a little at a time, not all at once. */
const MAX_PER_TICK = 2;

function localTime(ms: number): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: newsConfig.timeZone }).formatToParts(ms);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { hour: get("hour"), minute: get("minute") };
}

/** The same moment by day, or the next morning's opening when the newsroom is closed. */
function inWorkingHours(ms: number): number {
  const { fromHour, toHour } = newsConfig.queue;
  const { hour, minute } = localTime(ms);
  if (hour >= fromHour && hour < toHour) return ms;
  const hoursLeft = (fromHour - hour + 24) % 24;
  return ms + (hoursLeft * 60 - minute) * MINUTE;
}

/** Big news that is confirmed goes out at once, day or night. */
export function isBreaking(article: Article): boolean {
  return article.importance >= 5 && (article.verification?.level === "confirmed" || article.verification?.level === "official");
}

/**
 * Release times for `count` stories, spread evenly until the next collection.
 * The first one goes out at once unless something is still waiting before it.
 */
export function planSlots(count: number, now: number, lastQueued: number | null): number[] {
  const gap = Math.max(newsConfig.queue.minGapMinutes, Math.floor(newsConfig.queue.spreadMinutes / Math.max(1, count))) * MINUTE;
  const slots: number[] = [];
  let next = lastQueued !== null && lastQueued > now ? lastQueued + newsConfig.queue.minGapMinutes * MINUTE : now;
  for (let i = 0; i < count; i++) {
    next = inWorkingHours(next);
    slots.push(next);
    next += gap;
  }
  return slots;
}

/** Orders stories by importance, avoiding two of one section in a row. */
export function runningOrder(stories: Article[][]): Article[][] {
  const left = [...stories].sort((a, b) => b[0].importance - a[0].importance);
  const order: Article[][] = [];
  while (left.length) {
    const previous = order[order.length - 1]?.[0].category;
    const other = left.findIndex((s) => s[0].category !== previous);
    order.push(...left.splice(Math.max(0, other), 1));
  }
  return order;
}

/** Gives the stories of a finished collection their release times. Each story is a set of language versions. */
export async function scheduleStories(stories: Article[][], now = Date.now()): Promise<void> {
  const store = getStore();
  const ids = new Set(stories.flat().map((a) => a.id));
  const waiting = (await store.listArticles({ status: "queued", limit: 200 })).filter((a) => !ids.has(a.id));
  const lastQueued = waiting.length ? Math.max(...waiting.map((a) => Date.parse(a.publishedAt))) : null;
  const breaking = stories.filter((s) => isBreaking(s[0]));
  const ordinary = runningOrder(stories.filter((s) => !isBreaking(s[0])));
  const slots = planSlots(ordinary.length, now, lastQueued);
  for (const article of breaking.flat()) await store.updateArticle(article.id, { publishedAt: new Date(now).toISOString() });
  for (const [i, story] of ordinary.entries()) {
    for (const article of story) await store.updateArticle(article.id, { publishedAt: new Date(slots[i]).toISOString() });
  }
}

/** Publishes the queued stories whose time has come and returns their articles. One that fails waits for the next call. */
export async function releaseDue(now = Date.now()): Promise<Article[]> {
  const store = getStore();
  const due = (await store.listArticles({ status: "queued", limit: 200 }))
    .filter((a) => Date.parse(a.publishedAt) <= now)
    .sort((a, b) => Number(isBreaking(b)) - Number(isBreaking(a)) || a.publishedAt.localeCompare(b.publishedAt));
  const keys = [...new Set(due.map((a) => a.storyKey))].slice(0, MAX_PER_TICK);
  const released: Article[] = [];
  for (const article of due.filter((a) => keys.includes(a.storyKey))) {
    try {
      await publishArticle(article.id);
      released.push(article);
    } catch (err) {
      console.error(`release ${article.slug}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return released;
}
