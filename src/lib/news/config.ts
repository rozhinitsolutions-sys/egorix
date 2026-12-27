import { CATEGORY_IDS, type CategoryId } from "./types";

function env(name: string): string | undefined {
  const v = process.env[name];
  return v === undefined || v.trim() === "" ? undefined : v.trim();
}

/** A channel is written as "@name", "name", a t.me link or a numeric id. Telegram wants "@name" or the id. */
export function telegramChat(value: string | undefined): string | undefined {
  const chat = value?.replace(/^(?:https?:\/\/)?t\.me\//, "").replace(/\/$/, "");
  return !chat || chat.startsWith("@") || /^-?\d+$/.test(chat) ? chat || undefined : `@${chat}`;
}

const telegramChatId = telegramChat(env("TELEGRAM_CHAT_ID"));

function bool(name: string, fallback: boolean): boolean {
  const v = env(name)?.toLowerCase();
  if (v === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(v);
}

function int(name: string, fallback: number): number {
  const v = Number.parseInt(env(name) ?? "", 10);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

function list(name: string, fallback: string[]): string[] {
  const v = env(name);
  if (!v) return fallback;
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

/** A typo here would make the API reject every request, so fall back to the default. */
function effort(name: string, fallback: (typeof EFFORTS)[number]) {
  const v = env(name)?.toLowerCase();
  return EFFORTS.find((e) => e === v) ?? fallback;
}

export type Localized = Record<string, string>;

export type City = { id: string; name: Localized; lat: number; lon: number };

const aiSetting = (env("NEWS_AI") ?? "auto").toLowerCase();
const openRouterKey = env("OPENROUTER_API_KEY");
/** OpenRouter is the default service; a Claude API key alone selects the Claude API. */
const aiProvider: "openrouter" | "anthropic" = openRouterKey ? "openrouter" : "anthropic";
const aiModel = env("NEWS_AI_MODEL") ?? (aiProvider === "openrouter" ? "qwen/qwen3.8-flash" : "claude-opus-5-5");
const hasAiCredentials = Boolean(openRouterKey) || Boolean(env("ANTHROPIC_API_KEY") || env("ANTHROPIC_AUTH_TOKEN"));
const aiEnabled = aiSetting === "on" || aiSetting === "true" || (aiSetting === "auto" && hasAiCredentials);

/**
 * Every setting of the news section in one place. All values come from
 * environment variables (see .env.example) so the same build runs locally,
 * on Vercel and on a VPS.
 */
export const newsConfig = {
  siteUrl: (env("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  siteName: env("NEXT_PUBLIC_NEWS_SITE_NAME") ?? "Egorix News",
  /** Languages articles are written in. The first one is the main language. */
  contentLocales: list("NEWS_LOCALES", ["ru"]),
  timeZone: env("NEWS_TIMEZONE") ?? "Asia/Almaty",

  ingest: {
    sourcesFile: env("NEWS_SOURCES_FILE"),
    maxArticlesPerRun: int("NEWS_MAX_ARTICLES_PER_RUN", 8),
    /** Stories in 24 hours, drafts not counted. Few useful articles beat a stream of retold news. 0 = no limit. */
    maxPerDay: int("NEWS_MAX_PER_DAY", 12),
    maxItemAgeHours: int("NEWS_MAX_ITEM_AGE_HOURS", 24),
    /** How far back to look for an already published version of the same story. */
    dedupWindowHours: int("NEWS_DEDUP_WINDOW_HOURS", 36),
    autoPublish: bool("NEWS_AUTO_PUBLISH", true),
    useSourceImages: bool("NEWS_USE_SOURCE_IMAGES", false),
    fetchFullText: bool("NEWS_FETCH_FULL_TEXT", true),
    /** No new story is started after this many seconds: the host stops the run at 300. */
    runBudgetSeconds: int("NEWS_RUN_BUDGET_SECONDS", 150),
    /** A story not finished by then waits for the next run. Vercel stops a run after 300 seconds, and a cover may still be drawn. */
    runLimitSeconds: int("NEWS_RUN_LIMIT_SECONDS", 225),
    concurrency: int("NEWS_CONCURRENCY", 6),
    userAgent:
      env("NEWS_USER_AGENT") ??
      `Mozilla/5.0 (compatible; NewsAggregatorBot/1.0; +${(env("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000").replace(/\/$/, "")})`,
  },

  /** Collected stories are released one by one through the day. Needs /api/cron/publish on a schedule. */
  queue: {
    enabled: bool("NEWS_QUEUE", false),
    /** Stories of one collection are spread over this time; match it to the collection interval. */
    spreadMinutes: int("NEWS_QUEUE_SPREAD_MINUTES", 110),
    minGapMinutes: int("NEWS_QUEUE_MIN_GAP_MINUTES", 12),
    /** Local working hours. Outside them only confirmed breaking news goes out. */
    fromHour: int("NEWS_QUEUE_FROM_HOUR", 7),
    toHour: int("NEWS_QUEUE_TO_HOUR", 23),
  },

  verify: {
    /** true = nothing goes out by itself on the word of a single outlet. */
    requireTwoSources: bool("NEWS_REQUIRE_TWO_SOURCES", false),
    /** The AI repairs, releases or turns down doubtful articles itself. false = they wait for a human in the admin. */
    autoReview: bool("NEWS_AUTO_REVIEW", true),
    /** How long a doubtful single-source story waits for a second outlet. */
    waitHours: int("NEWS_WAIT_HOURS", 6),
  },

  ai: {
    enabled: aiEnabled,
    provider: aiProvider,
    openRouterKey,
    openRouterUrl: (env("OPENROUTER_BASE_URL") ?? "https://openrouter.ai/api/v1").replace(/\/$/, ""),
    model: aiModel,
    /**
     * The fact checker comes from another company than the writer: it makes
     * other mistakes and has other blind spots. Each also stands in for the
     * other when one refuses a story or is not available.
     */
    checkModel: env("NEWS_AI_CHECK_MODEL") ?? (aiProvider === "openrouter" ? "deepseek/deepseek-v4-flash-0731" : aiModel),
    /** Not every model on OpenRouter accepts an effort, so it is sent only when set. */
    effortSet: env("NEWS_AI_EFFORT") !== undefined,
    effort: effort("NEWS_AI_EFFORT", "medium"),
  },

  /** Cover illustrations, drawn when an article goes out. Need OpenRouter. */
  covers: {
    enabled: aiEnabled && aiProvider === "openrouter" && bool("NEWS_COVERS", true),
    model: env("NEWS_COVER_MODEL") ?? "recraft/recraft-v4.1-flash",
    /** Look for a free photo of the subject first and draw only when none fits. */
    photos: bool("NEWS_PHOTOS", true),
    photoApi: env("NEWS_PHOTO_API") ?? "https://en.wikipedia.org/w/api.php",
    /** Drawings a day. None by default: readers trust photos more, and an article without a photo gets the standard cover. */
    maxPerDay: int("NEWS_COVERS_PER_DAY", 0),
  },

  videos: {
    /** Videos of official YouTube channels on the front page, the video page and in matching articles. */
    enabled: bool("NEWS_VIDEOS", true),
  },

  ads: {
    /** Contact for advertisers. The page with banner formats appears once it is set. */
    contact: env("NEWS_AD_CONTACT"),
  },

  storage: {
    supabaseUrl: env("SUPABASE_URL") ?? env("NEXT_PUBLIC_SUPABASE_URL"),
    supabaseServiceKey: env("SUPABASE_SERVICE_ROLE_KEY"),
    dataDir: env("NEWS_DATA_DIR") ?? ".data",
  },

  secrets: {
    cron: env("CRON_SECRET"),
    adminPassword: env("ADMIN_PASSWORD"),
    /** Signs the admin cookie and salts IP hashes. Falls back to ADMIN_PASSWORD. */
    signing: env("NEWS_SECRET") ?? env("ADMIN_PASSWORD") ?? "dev-only-secret",
  },

  comments: {
    premoderation: bool("COMMENTS_PREMODERATION", false),
    aiModeration: bool("COMMENTS_AI_MODERATION", false),
    maxPerIpPer10Min: int("COMMENTS_MAX_PER_10_MIN", 3),
  },

  telegram: {
    botToken: env("TELEGRAM_BOT_TOKEN"),
    chatId: telegramChatId,
    ready: Boolean(env("TELEGRAM_BOT_TOKEN") && telegramChatId),
    /** The address readers subscribe at; a channel known by its number only has none. */
    channelUrl: telegramChatId?.startsWith("@") ? `https://t.me/${telegramChatId.slice(1)}` : undefined,
  },

  widgets: {
    /** nbk = National Bank of Kazakhstan (KZT), cbr = Bank of Russia (RUB), erapi = open.er-api.com */
    currencyProvider: (env("CURRENCY_PROVIDER") ?? "nbk") as "nbk" | "cbr" | "erapi",
    currencyBase: env("CURRENCY_BASE") ?? "KZT",
    currencies: list("CURRENCY_LIST", ["USD", "EUR", "RUB", "CNY"]),
    crypto: list("CRYPTO_LIST", ["bitcoin", "ethereum"]),
    cities: [
      { id: "almaty", name: { ru: "Алматы", en: "Almaty", kk: "Алматы" }, lat: 43.2389, lon: 76.8897 },
      { id: "astana", name: { ru: "Астана", en: "Astana", kk: "Астана" }, lat: 51.1694, lon: 71.4491 },
      { id: "shymkent", name: { ru: "Шымкент", en: "Shymkent", kk: "Шымкент" }, lat: 42.3417, lon: 69.5901 },
    ] satisfies City[],
  },
} as const;

export function isCategory(value: string): value is CategoryId {
  return (CATEGORY_IDS as readonly string[]).includes(value);
}

/** The language articles are shown in for a given interface language. */
export function contentLocaleFor(uiLocale: string): string {
  return newsConfig.contentLocales.includes(uiLocale) ? uiLocale : newsConfig.contentLocales[0];
}
