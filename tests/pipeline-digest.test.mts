import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { atom, encodeCp1251, hoursAgo, rss, startServer } from "./helpers";

// Fixture feeds served from a local HTTP server; the AI editor is off (digest mode).
let round = 1;
const srv = await startServer((req, res) => {
  const u = req.url ?? "";
  if (u === "/a.xml") {
    res.setHeader("content-type", "application/rss+xml; charset=utf-8");
    res.end(
      rss([
        { title: "Правительство утвердило новый бюджет на 2027 год", link: "https://a.example/budget?utm_source=rss", description: "<p>Бюджет утверждён на заседании.</p>", pubDate: hoursAgo(1) },
        { title: "В Астане прошёл международный турнир по шахматам", link: "https://a.example/chess", description: "Победил гроссмейстер из Алматы.", pubDate: hoursAgo(2) },
        { title: "Старая новость трёхдневной давности", link: "https://a.example/old", description: "Давно было.", pubDate: hoursAgo(72) },
      ]),
    );
  } else if (u === "/b.xml") {
    // Legacy encoding, declared only in the XML prolog.
    res.setHeader("content-type", "application/xml");
    res.end(
      encodeCp1251(
        rss(
          [{ title: "Правительство Казахстана утвердило бюджет на 2027 год", link: "https://b.example/news/1", description: "Документ подписан — «важный шаг».", pubDate: hoursAgo(1.5) }],
          "windows-1251",
        ),
      ),
    );
  } else if (u === "/c.xml") {
    res.setHeader("content-type", "application/atom+xml");
    const entries = [{ title: "Курс доллара на бирже превысил 500 тенге", link: "https://c.example/usd", summary: "Торги закрылись выше отметки.", updated: new Date(Date.now() - 3_600_000).toISOString() }];
    if (round === 2) {
      entries.push({ title: "Бюджет Казахстана на 2027 год утверждён правительством", link: "https://c.example/budget", summary: "Ещё одно сообщение.", updated: new Date().toISOString() });
    }
    res.end(atom(entries));
  } else if (u === "/broken.xml") {
    res.statusCode = 500;
    res.end("oops");
  } else {
    res.statusCode = 404;
    res.end();
  }
});

const dir = await mkdtemp(path.join(tmpdir(), "news-test-"));
const sourcesFile = path.join(dir, "sources.json");
await writeFile(
  sourcesFile,
  JSON.stringify([
    { id: "a", name: "Source A", url: `${srv.url}/a.xml`, defaultCategory: "kazakhstan", weight: 3 },
    { id: "b", name: "Source B", url: `${srv.url}/b.xml`, defaultCategory: "politics", weight: 2 },
    { id: "c", name: "Source C", url: `${srv.url}/c.xml`, defaultCategory: "economy", weight: 2 },
    { id: "broken", name: "Broken", url: `${srv.url}/broken.xml`, defaultCategory: "world" },
  ]),
);
Object.assign(process.env, {
  NEWS_AI: "off",
  NEWS_SOURCES_FILE: sourcesFile,
  NEWS_DATA_DIR: dir,
  NEWS_FETCH_FULL_TEXT: "false",
  SUPABASE_SERVICE_ROLE_KEY: "",
  TELEGRAM_BOT_TOKEN: "",
});

const { runIngest } = await import("../src/lib/news/ingest/pipeline");
const { getStore } = await import("../src/lib/news/store");

before(() => {});
after(() => srv.server.close());

test("first run groups the same story from two outlets and skips old items", async () => {
  const run = await runIngest();
  assert.equal(run.mode, "digest");
  assert.equal(run.sources.find((s) => s.sourceId === "broken")?.ok, false);
  assert.equal(run.created, 3, JSON.stringify(run, null, 2));
  const articles = await getStore().listArticles({ locale: "ru", limit: 10 });
  const budget = articles.find((a) => a.title.includes("бюджет"));
  assert.ok(budget, "budget story exists");
  assert.equal(budget.sources.length, 2);
  assert.ok(budget.sources.some((s) => s.title === "Правительство Казахстана утвердило бюджет на 2027 год"), "cp1251 decoded");
  assert.equal(budget.sources.find((s) => s.name === "Source A")?.url, "https://a.example/budget");
  assert.equal(budget.status, "published");
  assert.equal(budget.aiGenerated, false);
  assert.ok(!articles.some((a) => a.title.includes("Старая")));
});

test("second run attaches a new outlet to the published story instead of duplicating it", async () => {
  round = 2;
  const changed: string[] = [];
  const run = await runIngest({ onChange: (a) => changed.push(a.slug) });
  assert.equal(run.created, 0);
  assert.equal(run.merged, 1);
  const articles = await getStore().listArticles({ locale: "ru", limit: 10 });
  assert.equal(articles.length, 3);
  const budget = articles.find((a) => a.title.includes("бюджет"))!;
  assert.equal(budget.sources.length, 3);
  assert.deepEqual(changed, [budget.slug], "its page is refreshed, the others are not");
  const runs = await getStore().lastRuns(5);
  assert.equal(runs.length, 2);
});
