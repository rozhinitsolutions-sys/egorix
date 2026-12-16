export const CATEGORY_IDS = [
  "kazakhstan",
  "world",
  "politics",
  "economy",
  "society",
  "incidents",
  "tech",
  "sport",
  "culture",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export type ArticleStatus = "published" | "draft" | "hidden";

export type ArticleSource = {
  name: string;
  url: string;
  title: string;
};

export type Article = {
  id: string;
  slug: string;
  locale: string;
  title: string;
  lead: string;
  /** Paragraphs. A paragraph starting with "## " is rendered as a subheading. */
  body: string[];
  category: CategoryId;
  tags: string[];
  sources: ArticleSource[];
  imageUrl: string | null;
  imageCredit: string | null;
  status: ArticleStatus;
  /** true when the text was written by the AI editor, false for a plain digest. */
  aiGenerated: boolean;
  /** 1 (minor) .. 5 (top story). Used to pick the main story on the front page. */
  importance: number;
  /** Normalised title tokens, used to detect the same story arriving again. */
  storyKey: string;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type NewArticle = Omit<Article, "id" | "createdAt" | "updatedAt">;

export type CommentStatus = "approved" | "pending" | "rejected";

export type Comment = {
  id: string;
  articleId: string;
  parentId: string | null;
  authorName: string;
  body: string;
  status: CommentStatus;
  /** Reason the automatic filter held the comment, shown to moderators only. */
  moderationNote: string | null;
  ipHash: string;
  createdAt: string;
};

export type NewComment = Omit<Comment, "id" | "createdAt">;

/** One RSS source as configured in sources.ts or NEWS_SOURCES_FILE. */
export type FeedSource = {
  id: string;
  name: string;
  url: string;
  /** Category used when the AI editor is off or does not pick one. */
  defaultCategory: CategoryId;
  /** Lower weight = less trusted; clusters are ranked by the sum of weights. */
  weight?: number;
  enabled?: boolean;
};

/** One item read from a feed, before any processing. */
export type RawItem = {
  sourceId: string;
  sourceName: string;
  url: string;
  title: string;
  summary: string;
  /** Full text when the feed ships it (content:encoded, yandex:full-text). */
  content: string;
  imageUrl: string | null;
  publishedAt: string;
  defaultCategory: CategoryId;
  weight: number;
};

export type SourceRunResult = {
  sourceId: string;
  name: string;
  ok: boolean;
  items: number;
  error?: string;
};

export type IngestRun = {
  id: string;
  startedAt: string;
  finishedAt: string;
  mode: "ai" | "digest";
  sources: SourceRunResult[];
  fetchedItems: number;
  newItems: number;
  clusters: number;
  created: number;
  merged: number;
  skipped: number;
  drafts: number;
  errors: string[];
};
