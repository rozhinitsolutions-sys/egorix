import assert from "node:assert/strict";
import { after, test } from "node:test";
import type { Story } from "../src/lib/news/ingest/cluster";
import { pairsAnswer, startServer } from "./helpers";

// A real-sized selection: several requests side by side, one of them broken.
let requests = 0;
let broken = false;
let same = true;
let sectionOf: (n: number) => string = () => "tech";
const srv = await startServer((_req, res, body) => {
  requests++;
  const { messages } = JSON.parse(body) as { messages: { content: string }[] };
  const [system, prompt] = messages.map((m) => m.content);
  let content: string;
  if (system.includes("editor-in-chief")) {
    const found = [...prompt.matchAll(/<candidate id="(\d+)"[^>]*>\n(\D*(\d+))/g)].map((m) => ({ id: Number(m[1]), n: Number(m[3]) }));
    const stories: unknown[] = found.map(({ id, n }) => ({ id, score: String(100 - n), category: sectionOf(n), same_event_as: null, reason: "" }));
    // One entry misses the schema; the others must survive.
    stories.push({ id: "?", score: null });
    content = broken && found.some((f) => f.n === 0) ? "no idea" : JSON.stringify(stories);
  } else if (system.includes("compare pairs")) {
    content = JSON.stringify(pairsAnswer(prompt, same));
  } else {
    content = JSON.stringify({ duplicates: [{ id: 1, same_event_as: 0 }, { id: 0, same_event_as: 5 }, { id: 99, same_event_as: 0 }] });
  }
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content } }] }));
});
Object.assign(process.env, { OPENROUTER_API_KEY: "or-test", OPENROUTER_BASE_URL: srv.url, NEWS_AI: "auto", NEWS_AI_MODEL: "", NEWS_AI_CHECK_MODEL: "", NEWS_AI_EFFORT: "" });
const { balance, selectStories } = await import("../src/lib/news/ingest/desk");
after(() => srv.server.close());

const now = Date.now();
const stories = (count: number): Story[] =>
  Array.from({ length: count }, (_, n) => {
    const at = new Date(now).toISOString();
    const item = { url: `https://x.example/${n}`, title: `Событие ${n}`, summary: "", content: "", sourceId: `s${n}`, sourceName: `S${n}`, outlet: `s${n}`, owner: `s${n}`, weight: 2, defaultCategory: (["world", "tech", "sport"] as const)[n % 3], publishedAt: at, imageUrl: null, official: false, foreignLink: false };
    return { items: [item], tokens: [], newest: at, score: 2 } as unknown as Story;
  });

test("many stories are judged in parts, bad entries are skipped, and one event told twice is joined", async () => {
  const errors: string[] = [];
  const { picked } = await selectStories(stories(45), [], { useAi: true, now, onError: (m) => errors.push(m) });
  assert.equal(requests, 5);
  assert.deepEqual(errors, []);
  assert.equal(picked.length, 44);
  assert.deepEqual(picked[0].items.map((i) => i.title), ["Событие 0", "Событие 1"]);
  assert.equal(picked[1].items[0].title, "Событие 2");
});

test("a part without an answer does not stop the others", async () => {
  broken = true;
  const errors: string[] = [];
  const { picked } = await selectStories(stories(45), [], { useAi: true, now, onError: (m) => errors.push(m) });
  assert.match(errors.join(), /one part: .*required format \(no JSON\): no idea/);
  assert.ok(picked.length >= 24 && picked.length < 44);
});

test("a supposed duplicate that the second look does not confirm stays a story of its own", async () => {
  broken = false;
  same = false;
  const { picked } = await selectStories(stories(45), [], { useAi: true, now, onError: assert.fail });
  assert.equal(picked.length, 45);
  assert.ok(picked.every((s) => s.items.length === 1));
});

test("other news than technology needs a much higher score and never fills the page", async () => {
  sectionOf = (n) => (n % 2 ? "economy" : "tech");
  const { picked, rejected } = await selectStories(stories(40), [], { useAi: true, now, onError: assert.fail });
  const other = picked.filter((s) => s.category === "economy");
  // Scores are 100 minus the number: 99, 97 ... 85 pass.
  assert.equal(other.length, 8);
  assert.equal(picked.length, 28);
  assert.equal(rejected.length, 12);
  const six = balance(picked.map((story) => ({ story })), 6);
  assert.ok(six.filter((e) => e.story.category === "economy").length <= 2);
  const onlyTech = picked.filter((s) => s.category === "tech").map((story) => ({ story }));
  assert.equal(balance([...onlyTech.slice(0, 6), ...other.map((story) => ({ story }))], 6).filter((e) => e.story.category === "tech").length, 6);
});
