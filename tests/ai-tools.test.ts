import assert from "node:assert/strict";
import { test } from "node:test";
import { AI_SITE_GROUPS } from "../src/lib/news/ai-sites";
import { AI_KINDS, AI_LEADERS, AI_TASKS, AI_TOOLS, findTool, inTenge, offerIsOpen } from "../src/lib/news/ai-tools";
import { YEARS } from "../src/lib/news/calculators";
import { findGuide } from "../src/lib/news/guides";
import { fillPrompt, promptBlanks } from "../src/lib/news/prompt";

test("every AI service has both sides, a price in one currency and sources", () => {
  assert.equal(new Set(AI_TOOLS.map((t) => t.id)).size, AI_TOOLS.length);
  for (const t of AI_TOOLS) {
    assert.ok(t.what && t.free && t.kazakh && t.good.length && t.bad.length, t.id);
    assert.ok(t.sources.length > 0 && [t.url, ...t.sources.map((s) => s.url)].every((u) => u.startsWith("https://")), t.id);
    for (const p of t.plans) assert.ok(!p.kzt !== !p.usd, t.id);
  }
});

test("tasks lead to known services, and every service is used", () => {
  for (const task of AI_TASKS) assert.ok(task.prompt && task.tools.length && task.tools.every(findTool), task.id);
  for (const t of AI_TOOLS) assert.ok(AI_TASKS.some((task) => task.tools.includes(t.id)), t.id);
});

test("an offer disappears after its last day in Kazakhstan", () => {
  const offer = { text: "", until: "2026-12-31" };
  assert.equal(offerIsOpen(offer, new Date("2026-12-31T18:59:00Z")), true);
  assert.equal(offerIsOpen(offer, new Date("2026-12-31T19:00:00Z")), false);
  assert.equal(offerIsOpen(undefined), false);
});

test("dollars are shown in round tenge", () => assert.equal(inTenge(20, 467.53), 9350));

test("the fines in the AI guide follow the MRP", () => {
  const body = findGuide("ii-shtraf-markirovka")!.body.join(" ").replace(/\s/g, "");
  for (const y of [2026, 2027] as const) assert.ok(body.includes(String(15 * YEARS[y].mrp)), String(y));
});

test("a request is filled in as the reader types", () => {
  const prompt = "Письмо в [куда]. Ещё раз: [куда]. Текст: [вставьте текст]";
  assert.deepEqual(promptBlanks(prompt), ["куда", "вставьте текст"]);
  assert.equal(fillPrompt(prompt, { куда: " банк $& " }), "Письмо в банк $&. Ещё раз: банк $&. Текст: [вставьте текст]");
  assert.deepEqual(promptBlanks("Без пропусков"), []);
});

test("leaders, kinds and foreign sites hold together", () => {
  for (const l of AI_LEADERS) assert.ok(findTool(l.tool), l.job);
  for (const k of AI_KINDS) assert.ok(AI_TOOLS.some((t) => t.kind === k.id), k.id);
  const sites = AI_SITE_GROUPS.flatMap((g) => g.sites);
  assert.equal(new Set(sites.map((s) => s.url)).size, sites.length);
  for (const s of sites) assert.ok(s.url.startsWith("https://") && s.what && !s.tip.endsWith("."), s.name);
});
