import assert from "node:assert/strict";
import { test } from "node:test";
import { RADAR, STAGES } from "../src/lib/news/radar";
import { isTopic } from "../src/lib/news/topics";

test("every technology on the radar has a date, a use, a topic and sources", () => {
  for (const r of RADAR) {
    assert.ok(r.when && r.now && r.use && isTopic(r.topic), r.name);
    assert.ok(r.sources.length > 0 && r.sources.every((s) => s.url.startsWith("https://")), r.name);
  }
  for (const s of STAGES) assert.ok(RADAR.some((r) => r.stage === s), s);
});
