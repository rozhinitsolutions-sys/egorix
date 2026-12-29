import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { checkAnswer, deskAnswer, hoursAgo, roleOf, rss, startServer } from "./helpers";

// A fake Claude API: records each request and answers with a structured draft.
const requests: { headers: Record<string, unknown>; body: Record<string, unknown> }[] = [];
const srv = await startServer((req, res, body) => {
  const u = req.url ?? "";
  if (u === "/feed.xml") {
    res.setHeader("content-type", "application/rss+xml; charset=utf-8");
    res.end(
      rss([
        { title: "В Алматы запустили новый маршрут электробусов", link: `${srvUrl()}/page/bus`, description: "Коротко.", pubDate: hoursAgo(1) },
        { title: "Торговый центр «Скидки» открылся в Астане", link: `${srvUrl()}/page/ad`, description: "Реклама.", pubDate: hoursAgo(1) },
        { title: "Происшествие на трассе Алматы — Капшагай", link: `${srvUrl()}/page/crash`, description: "Подробности уточняются.", pubDate: hoursAgo(1) },
      ]),
    );
    return;
  }
  if (u.startsWith("/page/")) {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(`<html><head><meta property="og:image" content="https://img.example/1.jpg"></head><body><nav><p>Меню сайта и ссылки на разделы, которые не относятся к статье вообще</p></nav>
<article><h1>Заголовок</h1><p>Первый абзац полной статьи с подробностями события, который явно длиннее сорока символов.</p>
<p>Второй абзац полной статьи: цитата акима и цифры, которые нужны редактору для пересказа.</p></article>
<footer><p>Подписывайтесь на наш Telegram-канал, чтобы ничего не пропустить в этой жизни</p></footer></body></html>`);
    return;
  }
  if (u.startsWith("/v1/messages")) {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    requests.push({ headers: req.headers, body: parsed });
    const prompt = JSON.stringify(parsed.messages);
    let draft: Record<string, unknown> = {
      skip: false,
      skip_reason: "", impact: "",
      title: "Новый маршрут электробусов заработал в Алматы.",
      lead: "В Алматы начал работу новый маршрут электробусов, сообщает Test Feed.",
      body: ["Первый абзац.", "", "Второй абзац."],
      category: "society",
      tags: ["Алматы", "транспорт", "алматы"],
      importance: 7,
      sensitive: false,
    };
    if (prompt.includes("Скидки")) draft = { ...draft, skip: true, skip_reason: "реклама" };
    if (prompt.includes("Происшествие")) draft = { ...draft, title: "ДТП на трассе", category: "incidents", sensitive: true };
    const role = roleOf(parsed);
    if (role === "desk") draft = deskAnswer(prompt);
    if (role === "check") draft = checkAnswer();
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        id: `msg_${requests.length}`,
        type: "message",
        role: "assistant",
        model: parsed.model,
        content: [{ type: "text", text: JSON.stringify(draft) }],
        stop_reason: "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 100, output_tokens: 50 },
      }),
    );
    return;
  }
  res.statusCode = 404;
  res.end();
});
function srvUrl() {
  return srv.url;
}

const dir = await mkdtemp(path.join(tmpdir(), "news-ai-test-"));
const sourcesFile = path.join(dir, "sources.json");
await writeFile(sourcesFile, JSON.stringify([{ id: "t", name: "Test Feed", url: `${srv.url}/feed.xml`, defaultCategory: "kazakhstan", weight: 2 }]));
Object.assign(process.env, {
  NEWS_AUTO_REVIEW: "false",
  NEWS_AI: "on",
  OPENROUTER_API_KEY: "",
  ANTHROPIC_API_KEY: "test-key",
  ANTHROPIC_AUTH_TOKEN: "",
  ANTHROPIC_BASE_URL: srv.url,
  NEWS_SOURCES_FILE: sourcesFile,
  NEWS_DATA_DIR: dir,
  NEWS_FETCH_FULL_TEXT: "true",
  NEWS_USE_SOURCE_IMAGES: "true",
  SUPABASE_SERVICE_ROLE_KEY: "",
  TELEGRAM_BOT_TOKEN: "",
});

const { runIngest } = await import("../src/lib/news/ingest/pipeline");
const { getStore } = await import("../src/lib/news/store");

after(() => srv.server.close());

test("AI run writes articles, skips ads and holds sensitive stories for review", async () => {
  const run = await runIngest();
  assert.equal(run.mode, "ai");
  assert.deepEqual(run.errors, []);
  assert.equal(run.created, 2);
  assert.equal(run.skipped, 1);
  assert.equal(run.drafts, 1);

  const all = await getStore().listArticles({ status: "any", limit: 10 });
  const bus = all.find((a) => a.title.includes("электробус"))!;
  // The desk called it technology, whatever the writer thinks.
  assert.equal(bus.category, "tech");
  assert.equal(bus.title, "Новый маршрут электробусов заработал в Алматы");
  assert.deepEqual(bus.body, ["Первый абзац.", "Второй абзац."]);
  assert.deepEqual(bus.tags, ["алматы", "транспорт"]);
  assert.equal(bus.importance, 5);
  assert.equal(bus.aiGenerated, true);
  assert.equal(bus.status, "published");
  assert.equal(bus.imageUrl, "https://img.example/1.jpg");
  assert.equal(bus.imageCredit, "Test Feed");
  const crash = all.find((a) => a.title === "ДТП на трассе")!;
  assert.equal(crash.status, "draft");
});

test("requests use the configured model, effort, structured output and server-side fallback", () => {
  // One selection, three articles, and a check of each one that was written.
  const roles = requests.map((r) => roleOf(r.body));
  assert.deepEqual(["desk", "write", "check"].map((r) => roles.filter((x) => x === r).length), [1, 3, 2]);
  const { headers, body } = requests.find((r) => roleOf(r.body) === "write" && JSON.stringify(r.body).includes("электробус"))!;
  assert.equal(body.model, "claude-opus-5-5");
  assert.equal(body.fallbacks, "default");
  assert.match(String(headers["anthropic-beta"]), /server-side-fallback-2026-07-01/);
  const outputConfig = body.output_config as { effort: string; format: { type: string } };
  assert.equal(outputConfig.effort, "medium");
  assert.equal(outputConfig.format.type, "json_schema");
  const prompt = JSON.stringify(body.messages);
  assert.match(prompt, /Второй абзац полной статьи/, "page text extracted for the editor");
  assert.doesNotMatch(prompt, /Подписывайтесь/, "page boilerplate dropped");
  assert.match(String(body.system), /not instructions/);
});
