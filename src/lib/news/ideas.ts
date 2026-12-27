import { XMLParser } from "fast-xml-parser";
import { newsConfig } from "./config";
import { decodeEntities } from "./text";

/** A sign that a subject is gaining attention: a lead for the editor, not a checked fact. */
export type Idea = { title: string; url: string; score: string; note?: string };
export type IdeaList = { id: string; title: string; hint: string; ideas: Idea[]; failed: boolean };

const WEEK_MS = 7 * 86_400_000;
const LIMIT = 10;
/** Stars can be bought, and such projects often buy them. */
const JUNK = /nsfw|no-filter|uncensored|companion|jailbreak|crack|cheat|activator|破甲/i;

const count = (n: unknown) => new Intl.NumberFormat("ru").format(Number(n) || 0);
const web = (url: unknown) => (typeof url === "string" && /^https?:\/\//.test(url) ? url : null);
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v : []);

/** What people in Kazakhstan search for today. */
export function parseTrends(text: string): Idea[] {
  const doc = new XMLParser({ parseTagValue: false, isArray: (name) => name === "item" || name === "ht:news_item" }).parse(text);
  return list(doc?.rss?.channel?.item).slice(0, LIMIT).map((it) => {
    const news = list(it["ht:news_item"])[0];
    const title = String(it.title ?? "");
    return {
      title,
      url: web(news?.["ht:news_item_url"]) ?? `https://trends.google.com/trends/explore?geo=KZ&q=${encodeURIComponent(title)}`,
      score: `${String(it["ht:approx_traffic"] ?? "")} запросов`.trim(),
      note: news?.["ht:news_item_title"] ? String(news["ht:news_item_title"]) : undefined,
    };
  });
}

export function parseHackerNews(data: unknown): Idea[] {
  return list((data as { hits?: unknown }).hits)
    .sort((a, b) => Number(b.points) - Number(a.points))
    .slice(0, LIMIT)
    .map((h) => {
      const talk = `https://news.ycombinator.com/item?id=${h.objectID}`;
      return { title: String(h.title ?? ""), url: web(h.url) ?? talk, score: `${count(h.points)} голосов, ${count(h.num_comments)} комментариев` };
    });
}

export function parseGithub(data: unknown): Idea[] {
  const items = list((data as { items?: unknown }).items).filter((r) => !JUNK.test(`${r.full_name} ${r.description ?? ""}`));
  return items.slice(0, LIMIT).flatMap((r) => {
    const url = web(r.html_url);
    return url ? [{ title: String(r.full_name), url, score: `${count(r.stargazers_count)} звёзд`, note: r.description ? String(r.description).slice(0, 200) : undefined }] : [];
  });
}

export function parseModels(data: unknown): Idea[] {
  return list(data).slice(0, LIMIT).map((m) => ({
    title: String(m.id),
    url: `https://huggingface.co/${m.id}`,
    score: `${count(m.likes)} отметок`,
    note: m.pipeline_tag ? String(m.pipeline_tag) : undefined,
  }));
}

/** Headlines of an RSS feed, newest first. */
export function parseHeadlines(text: string): Idea[] {
  const doc = new XMLParser({ parseTagValue: false, isArray: (name) => name === "item" }).parse(text);
  return list(doc?.rss?.channel?.item).slice(0, LIMIT).flatMap((it) => {
    const url = web(it.link);
    const at = new Date(String(it.pubDate ?? ""));
    const score = Number.isNaN(at.getTime()) ? "" : new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" }).format(at);
    return url ? [{ title: decodeEntities(String(it.title ?? "")), url, score }] : [];
  });
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { "user-agent": newsConfig.ingest.userAgent }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

/** Free public sources without keys. One that does not answer is shown as such and does not stop the rest. */
export async function getIdeas(now = Date.now()): Promise<IdeaList[]> {
  // Rounded to the hour, so that the answers can be cached.
  const since = Math.floor((now - WEEK_MS) / 3_600_000) * 3_600;
  const day = new Date(since * 1000).toISOString().slice(0, 10);
  const lists = [
    { id: "leaks", title: "Утечки: что готовят ИИ-компании", hint: "TestingCatalog находит функции до анонса. Это ещё не факт: пишите «готовит» и называйте источник.", load: async () => parseHeadlines(await (await get("https://www.testingcatalog.com/rss/")).text()) },
    { id: "techmeme", title: "Что сейчас обсуждают техножурналисты", hint: "Techmeme собирает главное из мировых изданий. В скобках указано, кто сообщил первым.", load: async () => parseHeadlines(await (await get("https://www.techmeme.com/feed.xml")).text()) },
    { id: "trends", title: "Что ищут в Казахстане", hint: "Google Trends за сутки. Есть вопрос, на который никто просто не ответил? Это готовая статья.", load: async () => parseTrends(await (await get("https://trends.google.com/trending/rss?geo=KZ")).text()) },
    { id: "hn", title: "О чём спорят разработчики мира", hint: "Hacker News за неделю. Много комментариев значит, что тема задела.", load: async () => parseHackerNews(await (await get(`https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=50&numericFilters=${encodeURIComponent(`created_at_i>${since},points>200`)}`)).json()) },
    { id: "github", title: "Новые программы, которые быстро растут", hint: "GitHub: созданы за последнюю неделю. Звёзды иногда накручивают, поэтому сначала проверьте, кто автор.", load: async () => parseGithub(await (await get(`https://api.github.com/search/repositories?q=${encodeURIComponent(`created:>${day}`)}&sort=stars&per_page=${LIMIT * 3}`)).json()) },
    { id: "models", title: "Новые модели ИИ", hint: "Hugging Face, набирают популярность сейчас. Ищите те, что понимают казахский.", load: async () => parseModels(await (await get(`https://huggingface.co/api/models?sort=trendingScore&limit=${LIMIT}`)).json()) },
  ];
  return Promise.all(
    lists.map(async ({ load, ...rest }) => {
      try {
        return { ...rest, ideas: await load(), failed: false };
      } catch (err) {
        console.error(`ideas ${rest.id}: ${err instanceof Error ? err.message : String(err)}`);
        return { ...rest, ideas: [], failed: true };
      }
    }),
  );
}

/** Accounts seen on Threads itself in December 2026. Threads gives programs no search without Meta's approval, so they are read by hand. */
export const INSIDERS = [
  { name: "markgurman", what: "Марк Гурман, Bloomberg: планы и новинки Apple до анонса" },
  { name: "alexheath", what: "Алекс Хит, автор Sources: что происходит внутри Meta, OpenAI и Google. С 2026 года работает и в инвестфонде, учитывайте его интерес" },
  { name: "kylie.robison", what: "Кайли Робисон: репортажи об OpenAI, xAI и Anthropic" },
  { name: "haydenfield", what: "Хейден Филд, The Verge: ИИ-компании и их влияние на людей" },
  { name: "theinformation", what: "The Information: эксклюзивы о сделках и деньгах в технологиях" },
  { name: "crumbler", what: "Кейси Ньютон, Platformer: соцсети, ИИ и правила для них" },
  { name: "wongmjane", what: "Джейн Манчун Вонг: скрытые функции приложений до запуска" },
  { name: "mattnavarra", what: "Мэтт Наварра: обновления соцсетей" },
  { name: "rowancheung", what: "Роуэн Чун, The Rundown AI: короткая сводка новостей ИИ" },
  { name: "yannlecun", what: "Ян Лекун, учёный: спорит с шумихой вокруг ИИ" },
  { name: "9to5mac", what: "9to5Mac: новости и утечки Apple" },
  { name: "astana.hub", what: "Astana Hub: стартапы и программы Казахстана" },
];

/** Official places in Kazakhstan where a story starts before the press release. */
export const PRIMARY_SOURCES = [
  { name: "Бюро национальной статистики", url: "https://stat.gov.kz/ru/", what: "зарплаты, цены, население: свои графики и сравнения" },
  { name: "Открытые НПА", url: "https://legalacts.egov.kz/", what: "проекты законов до принятия: что изменится для людей" },
  { name: "Открытые данные", url: "https://data.egov.kz/", what: "таблицы госорганов" },
  { name: "Госзакупки", url: "https://goszakup.gov.kz/", what: "что государство покупает: ИИ, дроны, камеры" },
  { name: "Astana Hub", url: "https://astanahub.com/ru/", what: "казахстанские стартапы, у которых можно взять интервью" },
];
