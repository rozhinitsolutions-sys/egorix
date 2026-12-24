import assert from "node:assert/strict";
import { test } from "node:test";
const { findCliches, withoutDoubtfulImpact } = await import("../src/lib/news/ingest/rewrite");

test("stock phrases are found", () => {
  assert.equal(findCliches("Стоит отметить, что цены выросли. Таким образом, рынок изменился.").length, 2);
  assert.equal(findCliches("Это не просто закон, а новая веха.").length, 2);
});

test("plain news and people's own words pass", () => {
  assert.deepEqual(findCliches("Нацбанк сохранил ставку. Решение приняли 5 декабря."), []);
  assert.deepEqual(findCliches("«Стоит отметить, что мы готовы», — сказал министр."), []);
});

test("a doubtful note for the reader is dropped, other problems stay", () => {
  const draft = { title: "", lead: "", body: ["Абзац.", "> Цены вырастут. Это может ударить по рынку."], category: "tech", tags: [], importance: 3, sensitive: false, aiGenerated: true } as const;
  const problem = (fragment: string) => ({ fragment, kind: "unsupported" as const, explanation: "" });
  const check = (fragments: string[]) => ({ problems: fragments.map(problem), same_event: true, independent_sources: 1, conflicts: [], high_risk: false, fraud_risk: "none" as const, fraud_reason: "" });
  const run = (fragments: string[]) => withoutDoubtfulImpact({ ...draft, body: [...draft.body], tags: [] }, check(fragments));
  const dropped = run(["«Это может ударить по рынку»", "Абзац"]);
  assert.deepEqual([dropped.draft.body, dropped.check.problems.length], [["Абзац."], 1]);
  assert.equal(run(["Абзац"]).draft.body.length, 2);
});
