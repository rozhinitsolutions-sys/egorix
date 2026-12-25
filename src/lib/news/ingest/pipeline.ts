import { getRates } from "../widgets/currency";
import { randomUUID } from "node:crypto";
import { newsConfig } from "../config";
import { mapLimit } from "../http";
import { announce, illustrate } from "../publish";
import { releaseDue, scheduleStories } from "../schedule";
import { loadSources, ownerByName } from "../sources";
import { getStore } from "../store";
import { shortId, slugify, truncate } from "../text";
import type { Article, ArticleSource, IngestRun, RawItem, Verification } from "../types";
import { clusterItems, findExistingArticle, type Story } from "./cluster";
import { fetchArticleText } from "./extract";
import { digestStory, rewriteStory, withoutDoubtfulImpact, type Draft } from "./rewrite";
import { factCheck, type FactCheck } from "./factcheck";
import { balance, selectStories } from "./desk";
import { fetchFeed } from "./rss";
import { review } from "./review";
import { awaitsConfirmation, decide, shouldWait } from "./verify";

const MAX_SOURCES_PER_STORY = 4;
const MAX_TEXT_PER_SOURCE = 5000;

let running = false;

type Log = (message: string) => void;

function sourcesOf(items: RawItem[]): ArticleSource[] {
  return items.map((i) => ({ name: i.sourceName, url: i.url, title: i.title }));
}

/** Text for the AI editor: the feed's full text, else the page, else the summary. */
async function materialFor(item: RawItem): Promise<{ text: string; image: string | null }> {
  if (item.content.length >= 600) return { text: truncate(item.content, MAX_TEXT_PER_SOURCE), image: item.imageUrl };
  if (newsConfig.ingest.fetchFullText) {
    const page = await fetchArticleText(item.url);
    if (page.text.length > item.summary.length) {
      return { text: truncate(page.text, MAX_TEXT_PER_SOURCE), image: item.imageUrl ?? page.image };
    }
  }
  return { text: item.summary, image: item.imageUrl };
}

const FOREIGN_MONEY = /[$€£¥₽]|доллар|евро(?![а-яё])|рубл|юан|\b(?:USD|EUR|RUB|CNY|dollars?|euros?)\b/iu;

/** Rates for a sum in tenge, only for stories that name foreign money. */
async function ratesFor(texts: string[]): Promise<string | undefined> {
  if (!FOREIGN_MONEY.test(texts.join(" "))) return undefined;
  const rates = await getRates();
  return rates?.rates.map((r) => `${r.nominal} ${r.code} = ${r.value.toFixed(2)} ${rates.base}`).join("; ");
}

/** Writes the article, has it checked, and gives the writer one chance to correct it. */
async function writeChecked(
  story: Story,
  texts: string[],
  locale: string,
): Promise<{ kind: "skip"; reason: string } | { kind: "draft"; draft: Draft; check: FactCheck | "failed" }> {
  const first = await rewriteStory(story, texts, locale);
  if (first.kind === "skip") return first;
  const check = await factCheck(story, texts, first.draft);
  if (check === "failed" || check.problems.length === 0) return { ...first, check };
  const second = await rewriteStory(story, texts, locale, { draft: first.draft, problems: check.problems });
  if (second.kind === "skip") return { ...first, ...withoutDoubtfulImpact(first.draft, check) };
  const recheck = await factCheck(story, texts, second.draft);
  return recheck === "failed" ? { ...second, check: recheck } : { ...second, ...withoutDoubtfulImpact(second.draft, recheck) };
}

/**
 * Rebuilds a story from held drafts so it can be written again together with the
 * outlet that has now confirmed it.
 */
function withHeldSources(story: Story, held: Article): Story {
  const names = new Set(story.items.map((i) => i.sourceName));
  const earlier: RawItem[] = held.sources
    .filter((s) => !names.has(s.name))
    .map((s) => ({
      sourceId: s.name,
      sourceName: s.name,
      url: s.url,
      title: s.title,
      // A digest lead is the outlet's own excerpt; an AI lead is ours and proves nothing.
      summary: held.aiGenerated ? "" : held.lead,
      content: "",
      imageUrl: null,
      publishedAt: held.publishedAt,
      defaultCategory: held.category,
      outlet: s.name,
      owner: ownerByName(s.name),
      weight: held.verification?.holds.includes("low_trust") ? 1 : 2,
      official: false,
      foreignLink: false,
    }));
  return { ...story, items: [...story.items, ...earlier] };
}

async function createArticles(story: Story, run: IngestRun, log: Log): Promise<Article[]> {
  const store = getStore();
  // A link to a stranger's site is not used when the outlets' own reports are there.
  const own = story.items.filter((i) => !i.foreignLink);
  story.items = (own.length > 0 ? own : story.items).slice(0, MAX_SOURCES_PER_STORY);
  const useAi = newsConfig.ai.enabled;
  const material = useAi ? await Promise.all(story.items.map(materialFor)) : [];
  const texts = useAi ? material.map((m) => m.text) : story.items.map((i) => i.content || i.summary || i.title);
  if (useAi) story.rates = await ratesFor(texts);
  const image = newsConfig.ingest.useSourceImages
    ? (story.items.map((it, i) => ({ url: material[i]?.image ?? it.imageUrl, credit: it.sourceName })).find((x) => x.url) ?? null)
    : null;

  // Without AI only the main language can be served (nothing to translate with).
  const locales = useAi ? newsConfig.contentLocales : newsConfig.contentLocales.slice(0, 1);

  // Write every language before saving any: if one fails, nothing is stored and
  // the next run retries the whole story instead of leaving it half translated.
  const drafts: { locale: string; draft: Draft; verification: Verification }[] = [];
  for (const locale of locales) {
    const result = useAi ? await writeChecked(story, texts, locale) : { kind: "draft" as const, draft: digestStory(story), check: null };
    if (result.kind === "skip") {
      run.skipped++;
      log(`  skip: ${story.items[0].title} (${result.reason})`);
      return [];
    }
    const { draft, check } = result;
    if (check && newsConfig.verify.autoReview) {
      const verdict = await review(story, texts, draft, check);
      if (verdict.kind === "reject") {
        run.skipped++;
        run.rejected.unshift({ title: draft.title, reason: `не прошла проверку: ${verdict.reason}` });
        log(`  turned down: ${draft.title} (${verdict.reason})`);
        return [];
      }
      drafts.push({ locale, draft: verdict.draft, verification: verdict.verification });
      continue;
    }
    drafts.push({ locale, draft, verification: decide({ items: story.items, texts, check, sensitive: draft.sensitive }) });
  }

  // A doubt about one language version holds all of them for the editor.
  const needsReview = drafts.some((d) => d.verification.holds.length > 0);
  const status = needsReview ? "draft" : newsConfig.queue.enabled ? "queued" : "published";
  // Queued stories get their real time when the run ends; this one holds if it breaks off.
  const publishedAt = new Date(Date.now() + (status === "queued" ? 3_600_000 : 0)).toISOString();
  const created: Article[] = [];
  for (const { locale, draft, verification } of drafts) {
    const article = await store.insertArticle({
      slug: `${slugify(draft.title)}-${shortId()}`,
      locale,
      title: draft.title,
      lead: draft.lead,
      body: draft.body,
      category: draft.category,
      tags: draft.tags,
      sources: sourcesOf(story.items),
      imageUrl: image?.url ?? null,
      imageCredit: image?.credit ?? null,
      status,
      aiGenerated: draft.aiGenerated,
      importance: draft.importance,
      storyKey: story.tokens.join(" "),
      verification,
      publishedAt,
    });
    created.push(article);
    if (needsReview) run.drafts++;
    log(`  ${status} [${locale}] ${article.title} (${verification.level}${verification.holds.length ? `; ${verification.holds.join(", ")}` : ""})`);
  }
  return created;
}

/**
 * One collection run: read every feed, drop items seen before, group the rest
 * into stories, attach new sources to stories already published, and write up
 * to NEWS_MAX_ARTICLES_PER_RUN new articles. Stories left over stay unseen and
 * are picked up by the next run while they are still fresh.
 */
/** Gives up waiting at the deadline, so that the run can still save its log and the finished stories. */
async function before<T>(deadline: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("not finished in time, left for the next run")), Math.max(0, deadline - Date.now()));
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

type Options = {
  maxArticles?: number;
  log?: Log;
  /** Called for every article whose page looks different now. */
  onChange?: (article: Article) => void;
};

export async function runIngest(options: Options = {}): Promise<IngestRun> {
  if (running) throw new Error("a collection run is already in progress");
  running = true;
  const log: Log = options.log ?? (() => {});
  const store = getStore();
  const hardStop = Date.now() + newsConfig.ingest.runLimitSeconds * 1000;
  const run: IngestRun = {
    id: randomUUID(),
    startedAt: new Date().toISOString(),
    finishedAt: "",
    mode: newsConfig.ai.enabled ? "ai" : "digest",
    sources: [],
    fetchedItems: 0,
    newItems: 0,
    clusters: 0,
    created: 0,
    merged: 0,
    skipped: 0,
    waiting: 0,
    rejected: [],
    drafts: 0,
    errors: [],
  };

  try {
    const sources = await loadSources();
    log(`Reading ${sources.length} feeds (store: ${store.kind}, mode: ${run.mode})`);
    const perSource = await mapLimit(sources, 10, async (source) => {
      try {
        const items = await fetchFeed(source);
        run.sources.push({ sourceId: source.id, name: source.name, ok: true, items: items.length });
        return items;
      } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        run.sources.push({ sourceId: source.id, name: source.name, ok: false, items: 0, error });
        log(`  feed failed: ${source.name}: ${error}`);
        return [];
      }
    });

    if (run.sources.length > 0 && run.sources.every((s) => !s.ok)) run.errors.push("no feed could be read");

    const now = Date.now();
    const perDay = newsConfig.ingest.maxPerDay;
    const lastDay = perDay > 0 ? await store.recentArticles(new Date(now - 24 * 3_600_000).toISOString()) : [];
    const outToday = new Set(lastDay.filter((a) => a.status === "published" || a.status === "queued").map((a) => a.storyKey)).size;
    const maxArticles = Math.min(options.maxArticles ?? newsConfig.ingest.maxArticlesPerRun, perDay > 0 ? Math.max(0, perDay - outToday) : Infinity);
    if (maxArticles === 0) {
      log(`The daily limit of ${perDay} stories is reached`);
      return run;
    }
    const stopStarting = now + newsConfig.ingest.runBudgetSeconds * 1000;
    const oldest = new Date(now - newsConfig.ingest.maxItemAgeHours * 3_600_000).toISOString();
    const future = new Date(now + 3_600_000).toISOString();
    const byUrl = new Map<string, RawItem>();
    for (const item of perSource.flat()) {
      run.fetchedItems++;
      if (item.publishedAt >= oldest && item.publishedAt <= future && !byUrl.has(item.url)) byUrl.set(item.url, item);
    }

    const seen = await store.seenUrls([...byUrl.keys()]);
    const fresh = [...byUrl.values()].filter((i) => !seen.has(i.url));
    run.newItems = fresh.length;
    const stories = clusterItems(fresh);
    run.clusters = stories.length;
    log(`${run.fetchedItems} items, ${fresh.length} new, ${stories.length} stories`);

    if (newsConfig.verify.autoReview) {
      // Nobody confirmed them within a day: old news by now. They can still be found in the database.
      for (const a of await store.listArticles({ status: "draft", limit: 200 })) {
        if (awaitsConfirmation(a.verification) && now - Date.parse(a.createdAt) > 24 * 3_600_000) await store.updateArticle(a.id, { status: "hidden" });
      }
    }

    const recent = await store.recentArticles(new Date(now - newsConfig.ingest.dedupWindowHours * 3_600_000).toISOString());
    const confirmedNow: { story: Story; replaces: Article[] }[] = [];
    const candidates: Story[] = [];
    for (const story of stories) {
      const existing = findExistingArticle(story, recent);
      if (existing) {
        // The same event again: add the new outlets to every language version.
        const siblings = recent.filter((a) => a.storyKey === existing.storyKey);
        const outlets = new Set(existing.sources.map((s) => s.name));
        const confirmed = story.items.some((i) => !outlets.has(i.sourceName));
        if (confirmed && siblings.every((a) => a.status === "draft" && awaitsConfirmation(a.verification))) {
          // It was held for want of a second outlet, and here it is: write it anew.
          confirmedNow.push({ story: withHeldSources(story, existing), replaces: siblings });
          continue;
        }
        for (const article of siblings) {
          const known = new Set(article.sources.map((s) => s.url));
          const extra = sourcesOf(story.items).filter((s) => !known.has(s.url));
          if (extra.length) {
            article.sources = [...article.sources, ...extra];
            await store.updateArticle(article.id, { sources: article.sources });
            options.onChange?.(article);
          }
        }
        await store.markSeen(story.items.map((i) => ({ url: i.url, title: i.title, sourceId: i.sourceId })));
        run.merged++;
      } else {
        candidates.push(story);
      }
    }

    // The choice comes before the wait: the editor may recognise two headlines as
    // one event, and then the story is confirmed already.
    const desk = await selectStories(candidates, recent, {
      useAi: newsConfig.ai.enabled,
      now,
      onError: (message) => run.errors.push(message),
    });
    for (const { story, reason } of desk.rejected) {
      run.skipped++;
      if (run.rejected.length < 40) run.rejected.push({ title: story.items[0].title, reason });
      await store.markSeen(story.items.map((i) => ({ url: i.url, title: i.title, sourceId: i.sourceId })));
    }
    const ready = desk.picked.filter((story) => !shouldWait(story, now));
    run.waiting = desk.picked.length - ready.length;
    // Stories over the limit stay unseen and compete again in the next run.
    const toCreate = [
      ...confirmedNow.slice(0, maxArticles),
      ...balance(ready.map((story) => ({ story, replaces: [] as Article[] })), Math.max(0, maxArticles - confirmedNow.length)),
    ];

    const queued: Article[][] = [];
    await mapLimit(toCreate, newsConfig.ingest.concurrency, async ({ story, replaces }) => {
      // Checked stories take longer; the rest stay unseen for the next run.
      if (Date.now() > stopStarting) return;
      try {
        const articles = await before(hardStop, createArticles(story, run, log));
        await store.markSeen(story.items.map((i) => ({ url: i.url, title: i.title, sourceId: i.sourceId })));
        run.created += articles.length;
        if (articles.length) for (const old of replaces) await store.deleteArticle(old.id);
        if (articles[0]?.status === "queued") queued.push(articles);
        for (const article of articles) {
          if (article.status === "published") await illustrate(article);
          await announce(article).catch((err) => run.errors.push(`telegram: ${err instanceof Error ? err.message : String(err)}`));
        }
      } catch (err) {
        // Left unseen on purpose: the next run tries the story again.
        const message = err instanceof Error ? err.message : String(err);
        run.errors.push(`${story.items[0].title}: ${message}`);
        log(`  error: ${story.items[0].title}: ${message}`);
      }
    });
    if (queued.length) await scheduleStories(queued);
    if (newsConfig.queue.enabled) for (const article of await releaseDue()) options.onChange?.(article);
  } catch (err) {
    run.errors.push(err instanceof Error ? err.message : String(err));
  } finally {
    running = false;
    run.finishedAt = new Date().toISOString();
    run.sources.sort((a, b) => a.name.localeCompare(b.name));
    await store.saveRun(run).catch((err) => log(`could not save the run log: ${err}`));
  }

  log(`Done: ${run.created} created, ${run.merged} merged, ${run.skipped} skipped, ${run.waiting} waiting for a second source, ${run.drafts} to review, ${run.errors.length} errors`);
  return run;
}
