import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Article, Banner, Comment, CommentStatus, IngestRun, NewArticle, NewBanner, NewComment } from "../types";
import type { ListArticlesOptions, NewsStore, SeenItem } from "./types";

type ArticleRow = {
  id: string;
  slug: string;
  locale: string;
  title: string;
  lead: string;
  body: string[];
  category: Article["category"];
  tags: string[];
  sources: Article["sources"];
  image_url: string | null;
  image_credit: string | null;
  video: Article["video"];
  status: Article["status"];
  ai_generated: boolean;
  importance: number;
  story_key: string;
  verification: Article["verification"];
  published_at: string;
  created_at: string;
  updated_at: string;
};

type BannerRow = {
  id: string;
  slot: Banner["slot"];
  advertiser: string;
  link: string;
  image_url: string;
  active: boolean;
  starts_on: string | null;
  ends_on: string | null;
  views: number;
  clicks: number;
  created_at: string;
};

const fromBannerRow = (r: BannerRow): Banner => ({
  id: r.id,
  slot: r.slot,
  advertiser: r.advertiser,
  link: r.link,
  imageUrl: r.image_url,
  active: r.active,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  views: Number(r.views),
  clicks: Number(r.clicks),
  createdAt: r.created_at,
});

type CommentRow = {
  id: string;
  article_id: string;
  parent_id: string | null;
  author_name: string;
  body: string;
  status: CommentStatus;
  moderation_note: string | null;
  ip_hash: string;
  created_at: string;
};

const fromArticleRow = (r: ArticleRow): Article => ({
  id: r.id,
  slug: r.slug,
  locale: r.locale,
  title: r.title,
  lead: r.lead,
  body: r.body ?? [],
  category: r.category,
  tags: r.tags ?? [],
  sources: r.sources ?? [],
  imageUrl: r.image_url,
  imageCredit: r.image_credit,
  video: r.video ?? null,
  status: r.status,
  aiGenerated: r.ai_generated,
  importance: r.importance,
  storyKey: r.story_key,
  verification: r.verification ?? null,
  publishedAt: r.published_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toArticleRow = (a: Partial<Article>): Partial<ArticleRow> => {
  const row: Partial<ArticleRow> = {};
  if (a.slug !== undefined) row.slug = a.slug;
  if (a.locale !== undefined) row.locale = a.locale;
  if (a.title !== undefined) row.title = a.title;
  if (a.lead !== undefined) row.lead = a.lead;
  if (a.body !== undefined) row.body = a.body;
  if (a.category !== undefined) row.category = a.category;
  if (a.tags !== undefined) row.tags = a.tags;
  if (a.sources !== undefined) row.sources = a.sources;
  if (a.imageUrl !== undefined) row.image_url = a.imageUrl;
  if (a.imageCredit !== undefined) row.image_credit = a.imageCredit;
  if (a.video !== undefined) row.video = a.video;
  if (a.status !== undefined) row.status = a.status;
  if (a.aiGenerated !== undefined) row.ai_generated = a.aiGenerated;
  if (a.importance !== undefined) row.importance = a.importance;
  if (a.storyKey !== undefined) row.story_key = a.storyKey;
  if (a.verification !== undefined) row.verification = a.verification;
  if (a.publishedAt !== undefined) row.published_at = a.publishedAt;
  return row;
};

const fromCommentRow = (r: CommentRow): Comment => ({
  id: r.id,
  articleId: r.article_id,
  parentId: r.parent_id,
  authorName: r.author_name,
  body: r.body,
  status: r.status,
  moderationNote: r.moderation_note,
  ipHash: r.ip_hash,
  createdAt: r.created_at,
});

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Supabase: ${result.error.message}`);
  return result.data;
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Postgres through Supabase. Uses the service role key, so it must only ever
 * run on the server; the tables have row level security on and no policies,
 * which keeps them closed to the public anon key. Schema: supabase/schema.sql.
 */
export class SupabaseStore implements NewsStore {
  readonly kind = "supabase" as const;
  private readonly db: SupabaseClient;

  constructor(url: string, serviceKey: string) {
    this.db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  private articles() {
    return this.db.from("news_articles");
  }

  private comments() {
    return this.db.from("news_comments");
  }

  async listArticles(opts: ListArticlesOptions): Promise<Article[]> {
    const status = opts.status ?? "published";
    let q = this.articles().select("*");
    if (status !== "any") q = q.eq("status", status);
    if (opts.locale) q = q.eq("locale", opts.locale);
    if (opts.category) q = q.eq("category", opts.category);
    if (opts.excludeIds?.length) q = q.not("id", "in", `(${opts.excludeIds.join(",")})`);
    const offset = opts.offset ?? 0;
    const data = check(await q.order("published_at", { ascending: false }).range(offset, offset + opts.limit - 1));
    return (data as ArticleRow[]).map(fromArticleRow);
  }

  async searchArticles(stems: string[], locale: string, limit: number): Promise<Article[]> {
    let q = this.articles().select("*").eq("status", "published").eq("locale", locale);
    for (const s of stems) {
      // The stem goes into a filter expression, so nothing but letters and digits may pass.
      if (!/^[\p{L}\p{N}]+$/u.test(s)) return [];
      const pattern = `%${s.replaceAll("е", "_")}%`; // "е" may be written "ё"
      q = q.or(`title.ilike.${pattern},lead.ilike.${pattern}`);
    }
    return (check(await q.order("published_at", { ascending: false }).limit(limit)) as ArticleRow[]).map(fromArticleRow);
  }

  async countArticles(opts: Omit<ListArticlesOptions, "limit" | "offset" | "excludeIds">): Promise<number> {
    const status = opts.status ?? "published";
    let q = this.articles().select("id", { count: "exact", head: true });
    if (status !== "any") q = q.eq("status", status);
    if (opts.locale) q = q.eq("locale", opts.locale);
    if (opts.category) q = q.eq("category", opts.category);
    const res = await q;
    if (res.error) throw new Error(`Supabase: ${res.error.message}`);
    return res.count ?? 0;
  }

  async getArticleBySlug(slug: string): Promise<Article | null> {
    const data = check(await this.articles().select("*").eq("slug", slug).maybeSingle());
    return data ? fromArticleRow(data as ArticleRow) : null;
  }

  async getArticleById(id: string): Promise<Article | null> {
    const data = check(await this.articles().select("*").eq("id", id).maybeSingle());
    return data ? fromArticleRow(data as ArticleRow) : null;
  }

  async getArticlesByIds(ids: string[]): Promise<Article[]> {
    if (ids.length === 0) return [];
    const data = check(await this.articles().select("*").in("id", ids));
    return (data as ArticleRow[]).map(fromArticleRow);
  }

  async recentArticles(sinceIso: string): Promise<Article[]> {
    const data = check(
      await this.articles().select("*").gte("created_at", sinceIso).order("created_at", { ascending: false }).limit(2000),
    );
    return (data as ArticleRow[]).map(fromArticleRow);
  }

  async listBanners(): Promise<Banner[]> {
    const data = check(await this.db.from("news_banners").select("*").order("created_at", { ascending: false }).limit(200));
    return (data as BannerRow[]).map(fromBannerRow);
  }

  async addBanner(b: NewBanner): Promise<Banner> {
    const row = { slot: b.slot, advertiser: b.advertiser, link: b.link, image_url: b.imageUrl, active: b.active, starts_on: b.startsOn, ends_on: b.endsOn };
    return fromBannerRow(check(await this.db.from("news_banners").insert(row).select("*").single()) as BannerRow);
  }

  async setBannerActive(id: string, active: boolean): Promise<void> {
    check(await this.db.from("news_banners").update({ active }).eq("id", id));
  }

  async deleteBanner(id: string): Promise<void> {
    check(await this.db.from("news_banners").delete().eq("id", id));
  }

  async countBanner(id: string, event: "view" | "click"): Promise<void> {
    const { error } = await this.db.rpc("count_news_banner", { banner_id: id, event });
    if (error) throw new Error(`Supabase: ${error.message}`);
  }

  async saveImage(name: string, jpeg: Buffer): Promise<string> {
    const bucket = this.db.storage.from("covers");
    const { error } = await bucket.upload(name, jpeg, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw new Error(`cover upload: ${error.message}`);
    return bucket.getPublicUrl(name).data.publicUrl;
  }

  async insertArticle(article: NewArticle): Promise<Article> {
    const data = check(await this.articles().insert(toArticleRow(article)).select("*").single());
    return fromArticleRow(data as ArticleRow);
  }

  async updateArticle(id: string, patch: Partial<Article>): Promise<void> {
    check(await this.articles().update({ ...toArticleRow(patch), updated_at: new Date().toISOString() }).eq("id", id));
  }

  async deleteArticle(id: string): Promise<void> {
    check(await this.articles().delete().eq("id", id));
  }

  async seenUrls(urls: string[]): Promise<Set<string>> {
    const seen = new Set<string>();
    for (const part of chunks(urls, 40)) {
      const data = check(await this.db.from("news_seen_items").select("url").in("url", part));
      for (const row of data as { url: string }[]) seen.add(row.url);
    }
    return seen;
  }

  async markSeen(items: SeenItem[]): Promise<void> {
    for (const part of chunks(items, 200)) {
      const rows = part.map((i) => ({ url: i.url, title: i.title, source_id: i.sourceId }));
      check(await this.db.from("news_seen_items").upsert(rows, { onConflict: "url", ignoreDuplicates: true }));
    }
  }

  async listComments(articleId: string, status?: CommentStatus): Promise<Comment[]> {
    let q = this.comments().select("*").eq("article_id", articleId);
    if (status) q = q.eq("status", status);
    const data = check(await q.order("created_at", { ascending: true }).limit(1000));
    return (data as CommentRow[]).map(fromCommentRow);
  }

  async listCommentsByStatus(status: CommentStatus, limit: number): Promise<Comment[]> {
    const data = check(
      await this.comments().select("*").eq("status", status).order("created_at", { ascending: false }).limit(limit),
    );
    return (data as CommentRow[]).map(fromCommentRow);
  }

  async addComment(c: NewComment): Promise<Comment> {
    const row = {
      article_id: c.articleId,
      parent_id: c.parentId,
      author_name: c.authorName,
      body: c.body,
      status: c.status,
      moderation_note: c.moderationNote,
      ip_hash: c.ipHash,
    };
    const data = check(await this.comments().insert(row).select("*").single());
    return fromCommentRow(data as CommentRow);
  }

  async setCommentStatus(id: string, status: CommentStatus): Promise<void> {
    check(await this.comments().update({ status }).eq("id", id));
  }

  async deleteComment(id: string): Promise<void> {
    check(await this.comments().delete().eq("id", id));
  }

  async countCommentsByIpSince(ipHash: string, sinceIso: string): Promise<number> {
    const res = await this.comments()
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", sinceIso);
    if (res.error) throw new Error(`Supabase: ${res.error.message}`);
    return res.count ?? 0;
  }

  async commentCounts(articleIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const part of chunks(articleIds, 100)) {
      const data = check(await this.comments().select("article_id").eq("status", "approved").in("article_id", part));
      for (const row of data as { article_id: string }[]) counts[row.article_id] = (counts[row.article_id] ?? 0) + 1;
    }
    return counts;
  }

  async mostDiscussed(sinceIso: string, limit: number): Promise<{ articleId: string; count: number }[]> {
    const data = check(
      await this.comments().select("article_id").eq("status", "approved").gte("created_at", sinceIso).limit(5000),
    );
    const counts = new Map<string, number>();
    for (const row of data as { article_id: string }[]) counts.set(row.article_id, (counts.get(row.article_id) ?? 0) + 1);
    return [...counts.entries()]
      .map(([articleId, count]) => ({ articleId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  async saveRun(run: IngestRun): Promise<void> {
    check(await this.db.from("news_runs").insert({ id: run.id, started_at: run.startedAt, finished_at: run.finishedAt, data: run }));
  }

  async lastRuns(limit: number): Promise<IngestRun[]> {
    const data = check(await this.db.from("news_runs").select("data").order("started_at", { ascending: false }).limit(limit));
    return (data as { data: IngestRun }[]).map((r) => r.data);
  }
}
