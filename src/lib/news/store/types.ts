import type {
  Article,
  Banner,
  ArticleSource,
  ArticleStatus,
  CategoryId,
  Comment,
  CommentStatus,
  IngestRun,
  NewArticle,
  NewBanner,
  NewComment,
} from "../types";

export type ListArticlesOptions = {
  locale?: string;
  category?: CategoryId;
  /** Defaults to published only. */
  status?: ArticleStatus | "any";
  limit: number;
  offset?: number;
  excludeIds?: string[];
};

export type SeenItem = { url: string; title: string; sourceId: string };

/**
 * Everything the site needs from a database. Two implementations:
 * FileStore (one JSON file, for local development) and SupabaseStore (Postgres).
 */
export interface NewsStore {
  readonly kind: "file" | "supabase";

  listArticles(opts: ListArticlesOptions): Promise<Article[]>;
  /** Published articles with every one of the word beginnings (letters and digits only) in the title or lead, newest first. */
  searchArticles(stems: string[], locale: string, limit: number): Promise<Article[]>;
  countArticles(opts: Omit<ListArticlesOptions, "limit" | "offset" | "excludeIds">): Promise<number>;
  getArticleBySlug(slug: string): Promise<Article | null>;
  getArticleById(id: string): Promise<Article | null>;
  getArticlesByIds(ids: string[]): Promise<Article[]>;
  /** Articles of any status created after `sinceIso`, for duplicate detection. */
  recentArticles(sinceIso: string): Promise<Article[]>;
  insertArticle(article: NewArticle): Promise<Article>;
  updateArticle(id: string, patch: Partial<Pick<Article, "status" | "verification" | "publishedAt" | "sources" | "title" | "lead" | "body" | "imageUrl" | "imageCredit" | "video">>): Promise<void>;
  listBanners(): Promise<Banner[]>;
  addBanner(banner: NewBanner): Promise<Banner>;
  setBannerActive(id: string, active: boolean): Promise<void>;
  deleteBanner(id: string): Promise<void>;
  countBanner(id: string, event: "view" | "click"): Promise<void>;

  /** Stores a JPEG and returns the address readers load it from. */
  saveImage(name: string, jpeg: Buffer): Promise<string>;
  deleteArticle(id: string): Promise<void>;

  /** Returns the subset of `urls` that were already processed. */
  seenUrls(urls: string[]): Promise<Set<string>>;
  markSeen(items: SeenItem[]): Promise<void>;

  listComments(articleId: string, status?: CommentStatus): Promise<Comment[]>;
  listCommentsByStatus(status: CommentStatus, limit: number): Promise<Comment[]>;
  addComment(comment: NewComment): Promise<Comment>;
  setCommentStatus(id: string, status: CommentStatus): Promise<void>;
  deleteComment(id: string): Promise<void>;
  countCommentsByIpSince(ipHash: string, sinceIso: string): Promise<number>;
  /** Approved comment count per article id. */
  commentCounts(articleIds: string[]): Promise<Record<string, number>>;
  /** Article ids with the most approved comments since `sinceIso`. */
  mostDiscussed(sinceIso: string, limit: number): Promise<{ articleId: string; count: number }[]>;

  saveRun(run: IngestRun): Promise<void>;
  lastRuns(limit: number): Promise<IngestRun[]>;
}

export type { Article, ArticleSource };
