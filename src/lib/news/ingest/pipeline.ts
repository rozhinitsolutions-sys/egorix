import { randomUUID } from "node:crypto";
import { newsConfig } from "../config";
import { mapLimit } from "../http";
import { announce } from "../publish";
import { loadSources } from "../sources";
import { getStore } from "../store";
import { shortId, slugify, truncate } from "../text";
import type { Article, ArticleSource, IngestRun, RawItem } from "../types";
import { clusterItems, findExistingArticle, type Story } from "./cluster";
import { fetchArticleText } from "./extract";
import { digestStory, rewriteStory, type Draft, type RewriteResult } from "./rewrite";
import { fetchFeed } from "./rss";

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

async function createArticles(story: Story, run: IngestRun, log: Log): Promise<Article[]> {
  const store = getStore();
  story.items = story.items.slice(0, MAX_SOURCES_PER_STORY);
  const useAi = newsConfig.ai.enabled;
  const material = useAi ? await Promise.all(story.items.map(materialFor)) : [];
  const texts = material.map((m) => m.text);
  const image = newsConfig.ingest.useSourceImages
    ? (story.items.map((it, i) => ({ url: material[i]?.image ?? it.imageUrl, credit: it.sourceName })).find((x) => x.url) ?? null)
    : null;

  // Without AI only the main language can be served (nothing to translate with).
  const locales = useAi ? newsConfig.contentLocales : newsConfig.contentLocales.slice(0, 1);

  // Write every language before saving any: if one fails, nothing is stored and
  // the next run retries the whole story instead of leaving it half translated.
  const drafts: { locale: string; draft: Draft }[] = [];
  for (const locale of locales) {
    const result: RewriteResult = useAi ? await rewriteStory(story, texts, locale) : { kind: "draft", draft: digestStory(story) };
    if (result.kind === "skip") {
      run.skipped++;
      log(`  skip: ${story.items[0].title} (${result.reason})`);
      return [];
    }
    drafts.push({ locale, draft: result.draft });
  }

  // One language version flagged as sensitive holds all of them for the editor.
  const needsReview = drafts.some((d) => d.draft.sensitive) || !newsConfig.ingest.autoPublish;
  const publishedAt = new Date().toISOString();
  const created: Article[] = [];
  for (const { locale, draft } of drafts) {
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
      status: needsReview ? "draft" : "published",
      aiGenerated: draft.aiGenerated,
      importance: draft.importance,
      storyKey: story.tokens.join(" "),
      publishedAt,
    });
    created.push(article);
    if (needsReview) run.drafts++;
    log(`  ${needsReview ? "draft" : "published"} [${locale}] ${article.title}`);
  }
  return created;
}

/**
 * One collection run: read every feed, drop items seen before, group the rest
 * into stories, attach new sources to stories already published, and write up
 * to NEWS_MAX_ARTICLES_PER_RUN new articles. Stories left over stay unseen and
 * are picked up by the next run while they are still fresh.
 */
export async function runIngest(options: { maxArticles?: number; log?: Log } = {}): Promise<IngestRun> {
  if (running) throw new Error("a collection run is already in progress");
  running = true;
  const log: Log = options.log ?? (() => {});
  const store = getStore();
  const maxArticles = options.maxArticles ?? newsConfig.ingest.maxArticlesPerRun;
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
    drafts: 0,
    errors: [],
  };

  try {
    const sources = await loadSources();
    log(`Reading ${sources.length} feeds (store: ${store.kind}, mode: ${run.mode})`);
    const perSource = await mapLimit(sources, 6, async (source) => {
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

    const recent = await store.recentArticles(new Date(now - newsConfig.ingest.dedupWindowHours * 3_600_000).toISOString());
    const toCreate: Story[] = [];
    for (const story of stories) {
      const existing = findExistingArticle(story, recent);
      if (existing) {
        // The same event again: add the new outlets to every language version.
        const siblings = recent.filter((a) => a.storyKey === existing.storyKey);
        for (const article of siblings) {
          const known = new Set(article.sources.map((s) => s.url));
          const extra = sourcesOf(story.items).filter((s) => !known.has(s.url));
          if (extra.length) {
            article.sources = [...article.sources, ...extra];
            await store.updateArticle(article.id, { sources: article.sources });
          }
        }
        await store.markSeen(story.items.map((i) => ({ url: i.url, title: i.title, sourceId: i.sourceId })));
        run.merged++;
      } else if (toCreate.length < maxArticles) {
        toCreate.push(story);
      }
    }

    await mapLimit(toCreate, newsConfig.ingest.concurrency, async (story) => {
      try {
        const articles = await createArticles(story, run, log);
        await store.markSeen(story.items.map((i) => ({ url: i.url, title: i.title, sourceId: i.sourceId })));
        run.created += articles.length;
        for (const article of articles) {
          await announce(article).catch((err) => run.errors.push(`telegram: ${err instanceof Error ? err.message : String(err)}`));
        }
      } catch (err) {
        // Left unseen on purpose: the next run tries the story again.
        const message = err instanceof Error ? err.message : String(err);
        run.errors.push(`${story.items[0].title}: ${message}`);
        log(`  error: ${story.items[0].title}: ${message}`);
      }
    });
  } catch (err) {
    run.errors.push(err instanceof Error ? err.message : String(err));
  } finally {
    running = false;
    run.finishedAt = new Date().toISOString();
    run.sources.sort((a, b) => a.name.localeCompare(b.name));
    await store.saveRun(run).catch((err) => log(`could not save the run log: ${err}`));
  }

  log(`Done: ${run.created} created, ${run.merged} merged, ${run.skipped} skipped, ${run.drafts} to review, ${run.errors.length} errors`);
  return run;
}
