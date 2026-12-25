import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { checkAnswer, deskAnswer, hoursAgo, pairsAnswer, roleOf, rss, startServer } from "./helpers";

// Impact notes, short notes and the daily limit, through the whole chain.
const titles = ["Банк снизил ставку по ипотеке", "Вышел новый телефон", "Мессенджер сменил значок"];
let asked = 0;
const srv = await startServer((req, res, body) => {
  if (req.url === "/a.xml") {
    res.setHeader("content-type", "application/rss+xml; charset=utf-8");
    return res.end(rss(titles.map((title, i) => ({ title, link: `https://a.example/${i}`, description: `${title}. Подробности.`, pubDate: hoursAgo(1) }))));
  }
  asked++;
  const parsed = JSON.parse(body) as { model: string; messages: unknown; system?: unknown };
  const prompt = JSON.stringify(parsed.messages);
  const role = roleOf(parsed);
  const n = titles.findIndex((t) => prompt.includes(t));
  const answer =
    role === "desk" ? deskAnswer(prompt)
    : role === "pairs" ? pairsAnswer(prompt)
    : role === "check" ? checkAnswer()
    : { skip: false, skip_reason: "", title: titles[n], lead: "Лид.", body: ["Абзац."], impact: "Платёж станет меньше.", category: "tech", tags: [], importance: n === 2 ? 1 : 3, sensitive: false };
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ id: "m", type: "message", role: "assistant", model: parsed.model, content: [{ type: "text", text: JSON.stringify(answer) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
});
const dir = await mkdtemp(path.join(tmpdir(), "news-niche-test-"));
const sourcesFile = path.join(dir, "sources.json");
await writeFile(sourcesFile, JSON.stringify([{ id: "a", name: "A", url: `${srv.url}/a.xml`, defaultCategory: "tech", weight: 3 }]));
Object.assign(process.env, {
  NEWS_AI: "on", OPENROUTER_API_KEY: "", ANTHROPIC_API_KEY: "test-key", ANTHROPIC_AUTH_TOKEN: "", ANTHROPIC_BASE_URL: srv.url, NEWS_SOURCES_FILE: sourcesFile,
  NEWS_DATA_DIR: dir, NEWS_FETCH_FULL_TEXT: "false", SUPABASE_SERVICE_ROLE_KEY: "", TELEGRAM_BOT_TOKEN: "", NEWS_MAX_PER_DAY: "3", NEWS_QUEUE: "",
});
const { runIngest } = await import("../src/lib/news/ingest/pipeline");
const { getStore } = await import("../src/lib/news/store");
after(() => srv.server.close());

test("an ordinary story tells what it means for the reader, a short note does not", async () => {
  await runIngest();
  const articles = await getStore().listArticles({ status: "any", limit: 9 });
  const body = (t: string) => articles.find((a) => a.title === t)?.body;
  assert.deepEqual(body(titles[0]), ["Абзац.", "> Платёж станет меньше."]);
  assert.deepEqual(body(titles[2]), ["Абзац."]);
});

test("after the daily limit a run spends no tokens", async () => {
  const before = asked;
  titles.push("Приложение для налогов обновили");
  const run = await runIngest();
  assert.deepEqual([run.created, run.errors, asked - before], [0, [], 0]);
});

test("a hidden story does not use up the daily limit", async () => {
  const [first] = await getStore().listArticles({ limit: 1 });
  await getStore().updateArticle(first.id, { status: "hidden" });
  assert.equal((await runIngest()).created, 1);
});
