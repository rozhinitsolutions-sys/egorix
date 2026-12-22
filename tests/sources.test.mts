import assert from "node:assert/strict";
import { test } from "node:test";

Object.assign(process.env, { NEWS_AI: "off", NEWS_SOURCES_FILE: "" });
const { DEFAULT_SOURCES, loadSources } = await import("../src/lib/news/sources");

test("without AI only Russian feeds are read: nobody would translate the others", async () => {
  const used = await loadSources();
  assert.ok(used.length > 0 && used.length < DEFAULT_SOURCES.length);
  assert.ok(used.every((s) => !s.language));
});

test("source ids are unique", () => {
  assert.equal(new Set(DEFAULT_SOURCES.map((s) => s.id)).size, DEFAULT_SOURCES.length);
});
