import assert from "node:assert/strict";
import { test } from "node:test";
const { findCliches } = await import("../src/lib/news/ingest/rewrite");

test("stock phrases are found", () => {
  assert.equal(findCliches("Стоит отметить, что цены выросли. Таким образом, рынок изменился.").length, 2);
  assert.equal(findCliches("Это не просто закон, а новая веха.").length, 2);
});

test("plain news and people's own words pass", () => {
  assert.deepEqual(findCliches("Нацбанк сохранил ставку. Решение приняли 5 декабря."), []);
  assert.deepEqual(findCliches("«Стоит отметить, что мы готовы», — сказал министр."), []);
});
