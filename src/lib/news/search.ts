import { AI_SITE_GROUPS } from "./ai-sites";
import { AI_TASKS, AI_TOOLS, findTool } from "./ai-tools";
import { GUIDES } from "./guides";
import { RADAR } from "./radar";

export const MAX_QUERY = 80;

const WORDS = /[\p{L}\p{N}]+/gu;
const COMMON = new Set("а без в во для и из или к как ли на не о об от по про с со что это где the a for of to in and".split(" "));
const wordsOf = (text: string): string[] => text.toLowerCase().replaceAll("ё", "е").match(WORDS) ?? [];

/** Cuts the ending, so that "договора" finds "договор". Only letters and digits are left. */
const stem = (word: string): string => (word.length < 5 || /[\da-z]/.test(word) ? word : word.slice(0, word.length < 7 ? -1 : -2));

/** The words to look for. Small words count only when there is nothing else. */
export function queryStems(query: string): string[] {
  const words = wordsOf(query.slice(0, MAX_QUERY));
  const useful = words.filter((w) => !COMMON.has(w));
  return [...new Set((useful.length ? useful : words).map(stem))].slice(0, 8);
}

/** When fewer things than this have all the words, those with half of them are shown too. */
const ENOUGH = 3;

/** For every word: 3 = in the title, 1 = in the text, 0 = nowhere. */
export function hits(stems: string[], title: string, text: string): number[] {
  const inTitle = wordsOf(title);
  const inText = wordsOf(text);
  return stems.map((s) => (inTitle.some((w) => w.startsWith(s)) ? 3 : inText.some((w) => w.startsWith(s)) ? 1 : 0));
}

export type SearchDoc = { kind: "page" | "task" | "tool" | "guide" | "radar" | "site"; title: string; text: string; href: string; /** Searched, not shown. */ more?: string };

/** Everything on the site that is written by hand. */
export const SEARCH_DOCS: SearchDoc[] = [
  ...AI_TASKS.map((t) => ({ kind: "task" as const, title: t.title, text: t.why, href: `/news/ai#${t.id}`, more: `ИИ нейросеть ${t.tools.map((id) => findTool(id)?.name).join(" ")}` })),
  ...AI_TOOLS.map((t) => ({ kind: "tool" as const, title: t.name, text: t.what, href: `/news/ai#tool-${t.id}`, more: `ИИ нейросеть бесплатно ${t.free} ${t.good.join(" ")}` })),
  ...GUIDES.map((g) => ({ kind: "guide" as const, title: g.title, text: g.lead, href: `/news/guides/${g.slug}`, more: g.body.join(" ") })),
  ...RADAR.map((r, i) => ({ kind: "radar" as const, title: r.name, text: r.now, href: `/news/radar#r${i}`, more: r.use })),
  ...AI_SITE_GROUPS.flatMap((g) => g.sites).map((s) => ({ kind: "site" as const, title: s.name, text: s.what, href: "/news/ai/sites", more: "сайт об ИИ" })),
];

/** The best matches first. A word that few things have says more about what is wanted than a common one. */
export function best<T>(items: T[], stems: string[], texts: (item: T) => { title: string; text: string }, limit: number): T[] {
  if (stems.length === 0) return [];
  const rows = items.map((item) => {
    const { title, text } = texts(item);
    return { item, hits: hits(stems, title, text) };
  });
  const weights = stems.map((_, i) => Math.log(1 + rows.length / Math.max(1, rows.filter((r) => r.hits[i]).length)));
  const ranked = rows
    .map((r) => ({ item: r.item, found: r.hits.filter(Boolean).length, points: r.hits.reduce((sum, h, i) => sum + h * weights[i], 0) }))
    .filter((r) => r.found > 0 && r.found * 2 >= stems.length)
    .sort((a, b) => b.points - a.points);
  const full = ranked.filter((r) => r.found === stems.length);
  return (full.length < ENOUGH ? ranked : full).slice(0, limit).map((r) => r.item);
}
