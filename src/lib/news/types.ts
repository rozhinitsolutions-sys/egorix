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

/** Marks the paragraph of a body that tells what the news means for the reader. */
export const IMPACT_PREFIX = "> ";

/** Up to this importance a story is a short note: two or three sentences, no cover. */
export const BRIEF_IMPORTANCE = 2;
/** A short note by the AI desk: it goes to the list of briefs and gets no post of its own in the channel. */
export const isBrief = (a: { aiGenerated: boolean; importance: number }) => a.aiGenerated && a.importance <= BRIEF_IMPORTANCE;

/** Stored as the image credit of covers drawn by AI. */
export const AI_IMAGE_CREDIT = "ai";

/** Whom to name under a free photo. Stored as JSON in the image credit. */
export type PhotoCredit = { author: string; license: string; licenseUrl: string | null; page: string };

export function photoCredit(credit: string | null): PhotoCredit | null {
  if (!credit?.startsWith("{")) return null;
  try {
    const c = JSON.parse(credit) as PhotoCredit;
    return c.author && c.license && c.page ? c : null;
  } catch {
    return null;
  }
}

export type ArticleStatus = "published" | "queued" | "draft" | "hidden";

/** A YouTube video shown with an article. */
export type ArticleVideo = { id: string; title: string; channel: string };

export type ArticleSource = {
  name: string;
  url: string;
  title: string;
};

/**
 * confirmed: two or more independent outlets; official: the body itself reports
 * it; single: one outlet only.
 */
export type VerificationLevel = "confirmed" | "official" | "single";

/** Why a story was kept back for the editor. */
export type HoldReason =
  | "fraud"
  | "foreign_link"
  | "facts"
  | "mixed_events"
  | "single_source"
  | "low_trust"
  | "check_failed"
  | "sensitive"
  | "manual";

export type Verification = {
  level: VerificationLevel;
  /** Outlets that confirm the story on their own; reprints count once. */
  independentSources: number;
  checkedBy: "ai" | "rules";
  holds: HoldReason[];
  /** Details for the editor, never shown to readers. */
  notes: string[];
  /** Points on which the sources disagree. */
  conflicts: string[];
};

export type Article = {
  id: string;
  slug: string;
  locale: string;
  title: string;
  lead: string;
  /** Paragraphs. "## " starts a subheading, "> " the note on what the news means for the reader. */
  body: string[];
  category: CategoryId;
  tags: string[];
  sources: ArticleSource[];
  imageUrl: string | null;
  imageCredit: string | null;
  video?: ArticleVideo | null;
  status: ArticleStatus;
  /** true when the text was written by the AI editor, false for a plain digest. */
  aiGenerated: boolean;
  /** 1 (minor) .. 5 (top story). Used to pick the main story on the front page. */
  importance: number;
  /** Normalised title tokens, used to detect the same story arriving again. */
  storyKey: string;
  /** null for articles written before verification existed. */
  verification: Verification | null;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type NewArticle = Omit<Article, "id" | "createdAt" | "updatedAt">;

export type BannerSlot = "top" | "feed" | "article" | "sidebar";

export type Banner = {
  id: string;
  slot: BannerSlot;
  /** Shown next to the word "Реклама". */
  advertiser: string;
  link: string;
  imageUrl: string;
  active: boolean;
  /** YYYY-MM-DD in the site's time zone, both included. */
  startsOn: string | null;
  endsOn: string | null;
  views: number;
  clicks: number;
  createdAt: string;
};

export type NewBanner = Omit<Banner, "id" | "views" | "clicks" | "createdAt">;

/** Whether a banner's dates cover this day. Both are included; an empty one means no limit. */
export function coversDay({ startsOn, endsOn }: Pick<Banner, "startsOn" | "endsOn">, day: string): boolean {
  return (!startsOn || startsOn <= day) && (!endsOn || endsOn >= day);
}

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
  /** A state body or company reporting on itself: a primary source. */
  official?: boolean;
  /** Language of the feed, "ru" by default. Others are read only when the AI can translate. */
  language?: string;
  /** Shared by feeds of one newsroom, which cannot confirm each other. The id by default. */
  outlet?: string;
  /** Shared by newsrooms under one owner, whose reports count as one voice. The outlet by default. */
  owner?: string;
  /** Tried in turn when the main address does not answer. */
  alternates?: string[];
  /** Other domains of the same outlet that its items may link to. */
  domains?: string[];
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
  /** The newsroom behind the feed. */
  outlet: string;
  /** Who stands behind the newsroom: outlets of one owner count as one voice. */
  owner: string;
  official: boolean;
  /** The item leads to a site that is not the outlet's own. */
  foreignLink: boolean;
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
  /** Stories left for later runs until another outlet confirms them. */
  waiting: number;
  /** What the editor-in-chief step turned down, and why. */
  rejected: { title: string; reason: string }[];
  drafts: number;
  errors: string[];
};
