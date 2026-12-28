import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Article, Banner, Comment, CommentStatus, IngestRun, NewArticle, NewBanner, NewComment } from "../types";
import type { ListArticlesOptions, NewsStore, SeenItem } from "./types";

type Data = {
  articles: Article[];
  comments: Comment[];
  banners: Banner[];
  seen: Record<string, { title: string; sourceId: string; at: string }>;
  runs: IngestRun[];
};

const EMPTY: Data = { articles: [], comments: [], banners: [], seen: {}, runs: [] };
const MAX_SEEN = 20_000;
const MAX_RUNS = 50;

/**
 * Keeps everything in one JSON file. Good for local development and a single
 * small VPS; on serverless hosting (Vercel) the disk is not persistent, so use
 * Supabase there.
 */
export class FileStore implements NewsStore {
  readonly kind = "file" as const;
  private readonly file: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(dataDir: string) {
    this.file = path.resolve(dataDir, "news.json");
  }

  private async read(): Promise<Data> {
    try {
      const raw = await readFile(this.file, "utf8");
      return { ...EMPTY, ...(JSON.parse(raw) as Partial<Data>) };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY);
      throw err;
    }
  }

  /** Serialises read-modify-write cycles inside this process. */
  private mutate<T>(fn: (data: Data) => T | Promise<T>): Promise<T> {
    const run = this.queue.then(async () => {
      const data = await this.read();
      const result = await fn(data);
      await mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify(data), "utf8");
      await rename(tmp, this.file);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  private filter(data: Data, opts: Omit<ListArticlesOptions, "limit" | "offset">): Article[] {
    const status = opts.status ?? "published";
    const exclude = new Set(opts.excludeIds ?? []);
    return data.articles
      .filter(
        (a) =>
          (status === "any" || a.status === status) &&
          (!opts.locale || a.locale === opts.locale) &&
          (!opts.category || a.category === opts.category) &&
          !exclude.has(a.id),
      )
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  async listArticles(opts: ListArticlesOptions): Promise<Article[]> {
    const data = await this.read();
    const offset = opts.offset ?? 0;
    return this.filter(data, opts).slice(offset, offset + opts.limit);
  }

  async searchArticles(stems: string[], locale: string, limit: number): Promise<Article[]> {
    return this.filter(await this.read(), { locale })
      .filter((a) => {
        const text = `${a.title} ${a.lead}`.toLowerCase().replaceAll("ё", "е");
        return stems.every((s) => text.includes(s));
      })
      .slice(0, limit);
  }

  async countArticles(opts: Omit<ListArticlesOptions, "limit" | "offset" | "excludeIds">): Promise<number> {
    return this.filter(await this.read(), opts).length;
  }

  async getArticleBySlug(slug: string): Promise<Article | null> {
    return (await this.read()).articles.find((a) => a.slug === slug) ?? null;
  }

  async getArticleById(id: string): Promise<Article | null> {
    return (await this.read()).articles.find((a) => a.id === id) ?? null;
  }

  async getArticlesByIds(ids: string[]): Promise<Article[]> {
    const wanted = new Set(ids);
    return (await this.read()).articles.filter((a) => wanted.has(a.id));
  }

  async recentArticles(sinceIso: string): Promise<Article[]> {
    return (await this.read()).articles.filter((a) => a.createdAt >= sinceIso);
  }

  insertArticle(article: NewArticle): Promise<Article> {
    return this.mutate((data) => {
      const now = new Date().toISOString();
      const full: Article = { ...article, id: randomUUID(), createdAt: now, updatedAt: now };
      data.articles.push(full);
      return full;
    });
  }

  updateArticle(id: string, patch: Partial<Article>): Promise<void> {
    return this.mutate((data) => {
      const a = data.articles.find((x) => x.id === id);
      if (a) Object.assign(a, patch, { updatedAt: new Date().toISOString() });
    });
  }

  deleteArticle(id: string): Promise<void> {
    return this.mutate((data) => {
      data.articles = data.articles.filter((a) => a.id !== id);
      data.comments = data.comments.filter((c) => c.articleId !== id);
    });
  }

  async seenUrls(urls: string[]): Promise<Set<string>> {
    const data = await this.read();
    return new Set(urls.filter((u) => u in data.seen));
  }

  markSeen(items: SeenItem[]): Promise<void> {
    return this.mutate((data) => {
      const at = new Date().toISOString();
      for (const item of items) data.seen[item.url] = { title: item.title, sourceId: item.sourceId, at };
      const entries = Object.entries(data.seen);
      if (entries.length > MAX_SEEN) {
        entries.sort((a, b) => b[1].at.localeCompare(a[1].at));
        data.seen = Object.fromEntries(entries.slice(0, MAX_SEEN));
      }
    });
  }

  async listComments(articleId: string, status?: CommentStatus): Promise<Comment[]> {
    return (await this.read()).comments
      .filter((c) => c.articleId === articleId && (!status || c.status === status))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async listCommentsByStatus(status: CommentStatus, limit: number): Promise<Comment[]> {
    return (await this.read()).comments
      .filter((c) => c.status === status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  addComment(comment: NewComment): Promise<Comment> {
    return this.mutate((data) => {
      const full: Comment = { ...comment, id: randomUUID(), createdAt: new Date().toISOString() };
      data.comments.push(full);
      return full;
    });
  }

  setCommentStatus(id: string, status: CommentStatus): Promise<void> {
    return this.mutate((data) => {
      const c = data.comments.find((x) => x.id === id);
      if (c) c.status = status;
    });
  }

  deleteComment(id: string): Promise<void> {
    return this.mutate((data) => {
      data.comments = data.comments.filter((c) => c.id !== id && c.parentId !== id);
    });
  }

  async countCommentsByIpSince(ipHash: string, sinceIso: string): Promise<number> {
    return (await this.read()).comments.filter((c) => c.ipHash === ipHash && c.createdAt >= sinceIso).length;
  }

  async commentCounts(articleIds: string[]): Promise<Record<string, number>> {
    const wanted = new Set(articleIds);
    const counts: Record<string, number> = {};
    for (const c of (await this.read()).comments) {
      if (c.status === "approved" && wanted.has(c.articleId)) counts[c.articleId] = (counts[c.articleId] ?? 0) + 1;
    }
    return counts;
  }

  async mostDiscussed(sinceIso: string, limit: number): Promise<{ articleId: string; count: number }[]> {
    const counts = new Map<string, number>();
    for (const c of (await this.read()).comments) {
      if (c.status === "approved" && c.createdAt >= sinceIso) counts.set(c.articleId, (counts.get(c.articleId) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([articleId, count]) => ({ articleId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  async listBanners(): Promise<Banner[]> {
    return (await this.read()).banners.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  addBanner(banner: NewBanner): Promise<Banner> {
    return this.mutate((data) => {
      const full: Banner = { ...banner, id: randomUUID(), views: 0, clicks: 0, createdAt: new Date().toISOString() };
      data.banners.push(full);
      return full;
    });
  }

  setBannerActive(id: string, active: boolean): Promise<void> {
    return this.mutate((data) => {
      for (const b of data.banners) if (b.id === id) b.active = active;
    });
  }

  deleteBanner(id: string): Promise<void> {
    return this.mutate((data) => {
      data.banners = data.banners.filter((b) => b.id !== id);
    });
  }

  countBanner(id: string, event: "view" | "click"): Promise<void> {
    return this.mutate((data) => {
      for (const b of data.banners) if (b.id === id) b[event === "view" ? "views" : "clicks"]++;
    });
  }

  /** For local development only: the picture is kept inside the article. */
  async saveImage(_name: string, jpeg: Buffer): Promise<string> {
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  }

  saveRun(run: IngestRun): Promise<void> {
    return this.mutate((data) => {
      data.runs.unshift(run);
      data.runs = data.runs.slice(0, MAX_RUNS);
    });
  }

  async lastRuns(limit: number): Promise<IngestRun[]> {
    return (await this.read()).runs.slice(0, limit);
  }
}
