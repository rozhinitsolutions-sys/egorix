import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, test } from "node:test";
import type { Article, CategoryId, NewArticle } from "../src/lib/news/types";

Object.assign(process.env, {
  NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-digest-test-")), SUPABASE_SERVICE_ROLE_KEY: "", NEXT_PUBLIC_SITE_URL: "https://site.example",
  NEWS_TIMEZONE: "Asia/Almaty", NEWS_LOCALES: "ru", TELEGRAM_BOT_TOKEN: "secret-token", TELEGRAM_CHAT_ID: "https://t.me/test_channel",
});
type Post = { chat_id: string; text: string; link_preview_options: { url?: string; show_above_text?: boolean } };
let posts: Post[] = [];
let telegramAnswer = () => new Response("{}");
// No rates and no weather today: the digest must go out all the same.
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  if (!String(input).startsWith("https://api.telegram.org/")) return new Response("down", { status: 503 });
  posts.push(JSON.parse(String(init?.body)) as Post);
  return telegramAnswer();
}) as typeof fetch;

const { composeDigest, pickStories, sendDigest } = await import("../src/lib/news/digest");
const { TelegramError } = await import("../src/lib/news/ingest/telegram");
const { telegramChat } = await import("../src/lib/news/config");
const { announce } = await import("../src/lib/news/publish");
const { getStore } = await import("../src/lib/news/store");

const NOW = Date.parse("2026-12-26T03:30:00Z");
let n = 0;
const story = (title: string, category: CategoryId, importance: number, hoursAgo: number): NewArticle => ({
  slug: `story-${++n}`, locale: "ru", title, lead: "Лид.", body: ["Текст."], category, tags: [], imageUrl: null, imageCredit: null, video: null, sources: [], storyKey: `key${n}`,
  importance, aiGenerated: true, status: "published", verification: null, publishedAt: new Date(NOW - hoursAgo * 3_600_000).toISOString(),
});
const titles = (list: { title: string }[]) => list.map((a) => a.title);

beforeEach(() => {
  posts = [];
  telegramAnswer = () => new Response("{}");
});

test("the most important stories of the day come first, a subject takes two places while there is a choice", () => {
  const list = [
    story("Нацбанк снизил базовую ставку", "economy", 4, 2),
    story("Доллар упал ниже 450 тенге", "economy", 5, 3),
    story("Ипотека подорожала в январе", "economy", 4, 1),
    story("Вышел новый телефон Samsung", "tech", 3, 5),
    story("В Алматы открыли станцию метро", "kazakhstan", 3, 20),
    story("Старая новость про бюджет", "economy", 5, 30),
    story("Доллар упал ниже 450 тенге за сутки", "world", 3, 4),
  ] as Article[];
  const since = NOW - 86_400_000;
  assert.deepEqual(titles(pickStories(list, since)), [
    "Доллар упал ниже 450 тенге", "Ипотека подорожала в январе", "Вышел новый телефон Samsung", "В Алматы открыли станцию метро", "Нацбанк снизил базовую ставку",
  ]);
});

test("the post names the day, links every story, and gives rates, weather and a guide", () => {
  const stories = [{ ...story("Рост <10%: \"Kaspi\" & другие", "economy", 5, 1), slug: "rost" }] as Article[];
  const text = composeDigest({
    period: "day", locale: "ru", stories, now: NOW,
    rates: { base: "KZT", provider: "Национальный банк РК", date: "26.12.2026", rates: [{ code: "USD", nominal: 1, value: 456.73, change: 1.2 }, { code: "CNY", nominal: 10, value: 650, change: -5 }, { code: "RUB", nominal: 1, value: 5.5, change: 0 }] },
    weather: [{ city: { id: "almaty", name: { ru: "Алматы" }, lat: 0, lon: 0 }, temp: -16, feelsLike: -20, wind: 2, condition: "snow", isDay: true, min: -18, max: -7, aqi: 180, aqiLevel: "unhealthy" }],
  });
  assert.ok(text.startsWith('<b>Главное за сутки</b>\nСуббота, 26 декабря\n\n1. <a href="https://site.example/ru/news/rost">Рост &lt;10%: &quot;Kaspi&quot; &amp; другие</a>\n\n<b>Курсы на 26.12.2026</b>\nДоллар 456,73 ₸ (+1,20)\nЮань 65,00 ₸ (−0,50)\nРубль 5,50 ₸\nНациональный банк РК\n\n<b>Погода</b>\nАлматы: −16°, снег, днём до −7°, воздух вредный\n\n<b>Совет дня</b>\n<a href="https://site.example/ru/news/guides/'), text);
  assert.ok(text.endsWith('<a href="https://site.example/ru/news">Все новости</a>'));
  assert.doesNotMatch(composeDigest({ period: "day", locale: "kk", stories, now: NOW, rates: null, weather: [] }), /guides|Совет/);
});

test("the digest waits for three stories, then goes to the channel with a picture of the first one", async () => {
  const store = getStore();
  await store.insertArticle(story("Первая новость про ставку банка", "economy", 5, 2));
  await store.insertArticle(story("Вышел складной смартфон", "tech", 4, 3));
  assert.equal(await sendDigest("day", NOW), "few");
  assert.equal(posts.length, 0);
  await store.insertArticle(story("Мост через Иртыш открыт", "kazakhstan", 3, 100));
  assert.equal(await sendDigest("day", NOW), "few");
  assert.equal(await sendDigest("week", NOW), "sent");
  assert.equal(posts[0].chat_id, "@test_channel");
  assert.match(posts[0].text, /^<b>Главное за неделю<\/b>/);
  assert.match(posts[0].link_preview_options.url ?? "", /\/ru\/news\/story-/);
  assert.equal(posts[0].link_preview_options.show_above_text, true);
});

test("a refusal by Telegram says what to fix and keeps the key to itself", async () => {
  const problems = [[401, "Unauthorized", "token"], [404, "Not Found", "token"], [400, "Bad Request: chat not found", "chat"], [403, "Forbidden: bot is not a member of the channel chat", "rights"], [400, "Bad Request: need administrator rights in the channel chat", "rights"], [500, "Oops", "failed"]] as const;
  for (const [status, description, problem] of problems) {
    telegramAnswer = () => new Response(JSON.stringify({ ok: false, description }), { status });
    await assert.rejects(sendDigest("week", NOW), (err) => err instanceof TelegramError && err.problem === problem && !err.message.includes("secret-token"), `${status} ${description}`);
  }
});

test("a brief gets no post of its own in the channel", async () => {
  const article = { id: "1", createdAt: "", updatedAt: "", ...story("Заметка", "tech", 2, 1) } as Article;
  await announce(article);
  assert.equal(posts.length, 0);
  await announce({ ...article, importance: 3 });
  assert.equal(posts.length, 1);
});

test("the channel may be written in any usual way", () => {
  assert.deepEqual(["@kanal", "kanal", "t.me/kanal", "https://t.me/kanal/", "-1001234567890", undefined].map(telegramChat), ["@kanal", "@kanal", "@kanal", "@kanal", "-1001234567890", undefined]);
});
