import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { checkAnswer, deskAnswer, hoursAgo, roleOf, rss, startServer } from "./helpers";

// Two article languages, a fake Claude API and a fake Telegram API.
let kazakhFails = true;
const srv = await startServer((req, res, body) => {
  if (req.url === "/feed.xml") {
    res.setHeader("content-type", "application/rss+xml; charset=utf-8");
    res.end(
      rss([
        { title: "В Алматы запустили новый маршрут электробусов", link: "https://a.example/bus", description: "Коротко.", pubDate: hoursAgo(1) },
        { title: "Происшествие на трассе Капшагай", link: "https://a.example/crash", description: "Подробности уточняются.", pubDate: hoursAgo(1) },
      ]),
    );
    return;
  }
  const parsed = JSON.parse(body) as { model: string; messages: unknown; system?: unknown };
  const prompt = JSON.stringify(parsed.messages);
  const kazakh = prompt.includes("article in Kazakh");
  const crash = prompt.includes("Происшествие");
  res.setHeader("content-type", "application/json");
  const role = roleOf(parsed);
  if (kazakh && !crash && kazakhFails) {
    res.statusCode = 400;
    res.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "boom" } }));
    return;
  }
  const draft = {
    skip: false,
    skip_reason: "", impact: "",
    title: `${crash ? "ДТП" : "Электробусы"} ${kazakh ? "kk" : "ru"}`,
    lead: "Лид.",
    body: ["Абзац."],
    category: crash ? "incidents" : "society",
    tags: [],
    importance: 3,
    // Only the Kazakh version of the crash is flagged.
    sensitive: crash && kazakh,
  };
  res.end(
    JSON.stringify({
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: parsed.model,
      content: [{ type: "text", text: JSON.stringify(role === "desk" ? deskAnswer(prompt) : role === "check" ? checkAnswer() : draft) }],
      stop_reason: "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
  );
});

const telegram: string[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  if (String(input).startsWith("https://api.telegram.org/")) {
    telegram.push((JSON.parse(String(init?.body)) as { text: string }).text);
    return new Response("{}");
  }
  return realFetch(input, init);
}) as typeof fetch;

const dir = await mkdtemp(path.join(tmpdir(), "news-locales-test-"));
const sourcesFile = path.join(dir, "sources.json");
await writeFile(sourcesFile, JSON.stringify([{ id: "t", name: "Test Feed", url: `${srv.url}/feed.xml`, defaultCategory: "kazakhstan", weight: 2 }]));
Object.assign(process.env, {
  NEWS_AUTO_REVIEW: "false",
  NEWS_AI: "on",
  NEWS_AI_EFFORT: "hihg",
  NEWS_LOCALES: "ru,kk",
  OPENROUTER_API_KEY: "",
  ANTHROPIC_API_KEY: "test-key",
  ANTHROPIC_AUTH_TOKEN: "",
  ANTHROPIC_BASE_URL: srv.url,
  NEWS_SOURCES_FILE: sourcesFile,
  NEWS_DATA_DIR: dir,
  NEWS_FETCH_FULL_TEXT: "false",
  SUPABASE_SERVICE_ROLE_KEY: "",
  TELEGRAM_BOT_TOKEN: "test-token",
  TELEGRAM_CHAT_ID: "@test",
});

const { newsConfig } = await import("../src/lib/news/config");
const { runIngest } = await import("../src/lib/news/ingest/pipeline");
const { publishArticle } = await import("../src/lib/news/publish");
const { getStore } = await import("../src/lib/news/store");

const all = () => getStore().listArticles({ status: "any", limit: 20 });

after(() => {
  globalThis.fetch = realFetch;
  srv.server.close();
});

test("a mistyped effort falls back to the default", () => {
  assert.equal(newsConfig.ai.effort, "medium");
});

test("a story that fails in one language is not stored half translated", async () => {
  const run = await runIngest();
  assert.equal(run.errors.length, 1);
  assert.ok(!(await all()).some((a) => a.title.startsWith("Электробусы")));
  assert.equal(telegram.length, 0);
});

test("a story flagged in one language is held in every language", async () => {
  const crash = (await all()).filter((a) => a.title.startsWith("ДТП"));
  assert.deepEqual(crash.map((a) => `${a.locale}:${a.status}`).sort(), ["kk:draft", "ru:draft"]);
});

test("the next run writes the failed story in both languages and announces it once", async () => {
  kazakhFails = false;
  const run = await runIngest();
  assert.deepEqual(run.errors, []);
  const bus = (await all()).filter((a) => a.title.startsWith("Электробусы"));
  assert.deepEqual(bus.map((a) => `${a.locale}:${a.status}`).sort(), ["kk:published", "ru:published"]);
  assert.equal(telegram.length, 1);
  assert.match(telegram[0], /Электробусы ru/);
});

test("publishing a draft dates it now and announces it; restoring a hidden article does neither", async () => {
  const draft = (await all()).find((a) => a.title === "ДТП ru")!;
  await getStore().updateArticle(draft.id, { publishedAt: "2020-01-01T00:00:00.000Z" });
  await publishArticle(draft.id);
  const published = (await getStore().getArticleById(draft.id))!;
  assert.equal(published.status, "published");
  assert.ok(Date.now() - new Date(published.publishedAt).getTime() < 60_000);
  assert.equal(telegram.length, 2);
  assert.match(telegram[1], /ДТП ru/);

  await getStore().updateArticle(draft.id, { status: "hidden" });
  await publishArticle(draft.id);
  const restored = (await getStore().getArticleById(draft.id))!;
  assert.equal(restored.status, "published");
  assert.equal(restored.publishedAt, published.publishedAt);
  assert.equal(telegram.length, 2);
});
