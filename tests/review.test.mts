import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type { Story } from "../src/lib/news/ingest/cluster";
import type { FactCheck } from "../src/lib/news/ingest/factcheck";
import type { Draft } from "../src/lib/news/ingest/rewrite";
import { checkAnswer, startServer } from "./helpers";

let asked = 0;
let publish = true;
const srv = await startServer((_req, res) => {
  asked++;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ publish, reason: "назван ребёнок" }) } }] }));
});
Object.assign(process.env, { OPENROUTER_API_KEY: "or-test", OPENROUTER_BASE_URL: srv.url, NEWS_AI: "auto", NEWS_AUTO_PUBLISH: "" });
const { review } = await import("../src/lib/news/ingest/review");
after(() => srv.server.close());
beforeEach(() => {
  asked = 0;
  publish = true;
});

const item = (id: string, over = {}) => ({ url: `https://${id}.example/1`, title: "Открыли мост", summary: "", content: "", sourceId: id, sourceName: id, outlet: id, owner: id, weight: 2, defaultCategory: "economy", publishedAt: "", imageUrl: null, official: false, foreignLink: false, ...over });
const story = (...items: object[]) => ({ items, tokens: [], newest: "", score: 1 }) as unknown as Story;
const texts = ["Мост через реку открыли сегодня утром после ремонта", "Движение по новой переправе запустили, рассказали строители"];
const two = story(item("a"), item("b"));
const draft = (over: Partial<Draft> = {}): Draft => ({ title: "Мост открыли", lead: "Лид статьи.", body: ["Первый абзац.", "Второй с ошибкой."], category: "economy", tags: [], importance: 3, sensitive: false, aiGenerated: true, ...over });
const check = (fragments: string[] = [], over = {}) =>
  checkAnswer({ independent_sources: 2, problems: fragments.map((fragment) => ({ fragment, kind: "unsupported", explanation: "" })), ...over }) as FactCheck;

test("a paragraph with an error is cut, an error in the lead turns the article down", async () => {
  const cut = await review(two, texts, draft(), check(["«Второй с ошибкой»"]));
  assert.ok(cut.kind === "publish");
  assert.deepEqual([cut.draft.body, cut.verification.holds], [["Первый абзац."], []]);
  assert.equal((await review(two, texts, draft(), check(["Лид статьи"]))).kind, "reject");
  assert.equal((await review(two, texts, draft(), check(["чего нет в тексте"]))).kind, "reject");
  assert.equal(asked, 0);
});

test("fraud, mixed events and a failed check are never published", async () => {
  for (const c of [check([], { fraud_risk: "possible" }), check([], { same_event: false }), "failed" as const]) {
    assert.equal((await review(two, texts, draft(), c)).kind, "reject");
  }
  assert.equal((await review(story(item("a", { foreignLink: true })), texts.slice(0, 1), draft(), check())).kind, "reject");
});

test("a sensitive story needs two outlets and the standards editor", async () => {
  const sad = draft({ sensitive: true });
  const single = await review(story(item("a")), texts.slice(0, 1), sad, check());
  assert.ok(single.kind === "wait");
  assert.deepEqual([single.verification.holds, asked], [["single_source"], 0]);
  assert.equal((await review(two, texts, sad, check())).kind, "publish");
  publish = false;
  const no = await review(two, texts, sad, check());
  assert.ok(no.kind === "reject" && /назван ребёнок/.test(no.reason));
});
