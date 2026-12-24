import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { checkAnswer, deskAnswer, hoursAgo, pairsAnswer, roleOf, rss, startServer } from "./helpers";

// The whole chain with a fake Claude: selection, writing, checking, correction.
let round = 1;
let writes = 0;
const at = hoursAgo(1);
const srv = await startServer((req, res, body) => {
  if (req.url === "/a.xml" || req.url === "/b.xml") {
    const a = req.url === "/a.xml";
    const items = a
      ? [
          { title: "Метро продлят до аэропорта", link: "https://a.example/metro", description: "Линию продлят на 8 км.", pubDate: at },
          { title: "Директора комбината задержали", link: "https://a.example/arrest", description: "Подробностей нет.", pubDate: at },
          { title: "Звезда показала новую причёску", link: "https://a.example/star", description: "Фото.", pubDate: at },
        ]
      : [{ title: "Новая ветка подземки свяжет центр с воздушной гаванью", link: "https://b.example/metro", description: "Строители назвали сроки.", pubDate: at }];
    if (!a && round === 2) items.push({ title: "Задержали директора комбината", link: "https://b.example/arrest", description: "Полиция подтвердила это изданию.", pubDate: at });
    res.setHeader("content-type", "application/rss+xml; charset=utf-8");
    res.end(rss(items));
    return;
  }
  const parsed = JSON.parse(body) as { model: string; messages: unknown; system?: unknown };
  const prompt = JSON.stringify(parsed.messages);
  const role = roleOf(parsed);
  let answer: object;
  if (role === "desk") {
    const idOf = (title: string) => Number(prompt.match(new RegExp(`<candidate id=\\\\"(\\d+)\\\\"[^>]*>\\\\n[^<]*${title}`))?.[1] ?? -1);
    const metro = [idOf("Метро продлят"), idOf("Новая ветка")].sort((x, y) => x - y);
    answer = deskAnswer(prompt, {
      [idOf("Звезда")]: { score: 5, reason: "светская хроника" },
      ...(metro[0] >= 0 ? { [metro[1]]: { same_event_as: metro[0] } } : {}),
    });
  } else if (role === "pairs") {
    answer = pairsAnswer(prompt);
  } else if (role === "check") {
    const wrong = prompt.includes("80 км");
    answer = checkAnswer({
      independent_sources: 2,
      problems: wrong ? [{ fragment: "80 км", kind: "contradicted", explanation: "в источнике 8 км" }] : [],
    });
  } else {
    const metro = prompt.includes("Метро");
    const corrected = prompt.includes("<problems>");
    if (metro) writes++;
    answer = {
      skip: false,
      skip_reason: "", impact: "",
      title: metro ? "Метро дойдёт до аэропорта" : "Задержан директор комбината",
      lead: metro ? `Линию продлят на ${corrected ? "8" : "80"} км.` : "Об этом сообщили два издания.",
      body: ["Абзац."],
      category: "society",
      tags: [],
      importance: 3,
      sensitive: false,
    };
  }
  res.setHeader("content-type", "application/json");
  res.end(
    JSON.stringify({
      id: "msg_1", type: "message", role: "assistant", model: parsed.model,
      content: [{ type: "text", text: JSON.stringify(answer) }],
      stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
    }),
  );
});

const dir = await mkdtemp(path.join(tmpdir(), "news-checks-test-"));
const sourcesFile = path.join(dir, "sources.json");
await writeFile(
  sourcesFile,
  JSON.stringify(["a", "b"].map((id) => ({ id, name: `Source ${id}`, url: `${srv.url}/${id}.xml`, defaultCategory: "society", weight: 2 }))),
);
Object.assign(process.env, {
  NEWS_AI: "on",
  OPENROUTER_API_KEY: "",
  ANTHROPIC_API_KEY: "test-key",
  ANTHROPIC_AUTH_TOKEN: "",
  ANTHROPIC_BASE_URL: srv.url,
  NEWS_SOURCES_FILE: sourcesFile,
  NEWS_DATA_DIR: dir,
  NEWS_FETCH_FULL_TEXT: "false",
  SUPABASE_SERVICE_ROLE_KEY: "",
  TELEGRAM_BOT_TOKEN: "",
});
const { runIngest } = await import("../src/lib/news/ingest/pipeline");
const { getStore } = await import("../src/lib/news/store");
const all = () => getStore().listArticles({ status: "any", limit: 20 });
after(() => srv.server.close());

test("the desk merges one event told in different words and drops gossip; a wrong figure is corrected", async () => {
  const run = await runIngest();
  assert.deepEqual(run.errors, []);
  assert.deepEqual(run.rejected, [{ title: "Звезда показала новую причёску", reason: "светская хроника" }]);
  assert.equal(run.waiting, 1, "the arrest waits for a second outlet");
  const [metro, ...rest] = await all();
  assert.equal(rest.length, 0);
  assert.equal(metro.sources.length, 2);
  assert.equal(metro.lead, "Линию продлят на 8 км.");
  assert.equal(writes, 2);
  assert.equal(metro.status, "published");
  assert.equal(metro.verification?.level, "confirmed");
});

test("the waiting story goes out once another outlet confirms it", async () => {
  round = 2;
  const run = await runIngest();
  assert.deepEqual(run.errors, []);
  assert.equal(run.waiting, 0);
  const arrest = (await all()).find((a) => a.title.includes("комбината"))!;
  assert.equal(arrest.sources.length, 2);
  assert.equal(arrest.status, "published");
});

test("a draft held for one source is replaced when a second outlet appears", async () => {
  const store = getStore();
  const arrest = (await all()).find((a) => a.title.includes("комбината"))!;
  await store.updateArticle(arrest.id, {
    status: "draft",
    sources: arrest.sources.filter((s) => s.name === "Source a"),
    verification: { level: "single", independentSources: 1, checkedBy: "ai", holds: ["single_source"], notes: [], conflicts: [] },
  });
  // Only the second outlet's report is new.
  const file = path.join(dir, "news.json");
  const { readFile } = await import("node:fs/promises");
  const data = JSON.parse(await readFile(file, "utf8"));
  delete data.seen["https://b.example/arrest"];
  await writeFile(file, JSON.stringify(data));

  const run = await runIngest();
  assert.deepEqual(run.errors, []);
  const found = (await all()).filter((a) => a.title.includes("комбината"));
  assert.equal(found.length, 1);
  assert.notEqual(found[0].id, arrest.id);
  assert.equal(found[0].status, "published");
  assert.equal(found[0].sources.length, 2);
});
