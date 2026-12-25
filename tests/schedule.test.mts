import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { Article, CategoryId, NewArticle, VerificationLevel } from "../src/lib/news/types";

Object.assign(process.env, {
  NEWS_QUEUE: "true",
  NEWS_TIMEZONE: "Asia/Almaty",
  NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-schedule-test-")),
  SUPABASE_SERVICE_ROLE_KEY: "",
  TELEGRAM_BOT_TOKEN: "",
});
const { planSlots, releaseDue, runningOrder, scheduleStories } = await import("../src/lib/news/schedule");
const { getStore } = await import("../src/lib/news/store");

const MIN = 60_000;
const noon = Date.parse("2026-12-23T07:00:00Z"); // 12:00 in Almaty
const minutes = (slots: number[], from: number) => slots.map((s) => (s - from) / MIN);

const add = (key: string, category: CategoryId, importance: number, level: VerificationLevel = "single"): Promise<Article> =>
  getStore().insertArticle({
    slug: key, locale: "ru", title: key, lead: "", body: [], category, tags: [], sources: [], imageUrl: null, imageCredit: null,
    status: "queued", aiGenerated: true, importance, storyKey: key, publishedAt: new Date(noon + 60 * MIN).toISOString(),
    verification: { level, independentSources: 1, checkedBy: "ai", holds: [], notes: [], conflicts: [] },
  } satisfies NewArticle);

test("six stories fill the two hours until the next collection", () => {
  assert.deepEqual(minutes(planSlots(6, noon, null), noon), [0, 18, 36, 54, 72, 90]);
});

test("new stories line up behind the ones still waiting", () => {
  assert.deepEqual(minutes(planSlots(2, noon, noon + 30 * MIN), noon), [42, 97]);
});

test("nothing ordinary goes out at night: it waits for 7:00 local time", () => {
  const evening = Date.parse("2026-12-23T17:50:00Z"); // 22:50
  const [first, second] = planSlots(6, evening, null);
  assert.equal(first, evening);
  assert.equal(new Date(second).toISOString(), "2026-12-24T02:00:00.000Z");
});

test("sections alternate", () => {
  const story = (category: string, importance: number) => [{ category, importance } as Article];
  const order = runningOrder([story("tech", 4), story("tech", 4), story("sport", 3)]);
  assert.deepEqual(order.map((s) => s[0].category), ["tech", "sport", "tech"]);
});

test("breaking news goes out first, the rest one by one", async () => {
  const stories = [await add("a", "tech", 4), await add("b", "sport", 3), await add("c", "world", 5, "confirmed"), await add("d", "world", 5, "single")];
  await scheduleStories(stories.map((s) => [s]), noon);
  const status = async () => Object.fromEntries((await getStore().listArticles({ status: "any", limit: 9 })).map((a) => [a.slug, a.status]));
  assert.equal((await releaseDue(noon)).length, 2);
  assert.deepEqual(await status(), { a: "queued", b: "queued", c: "published", d: "published" });
  assert.equal((await releaseDue(noon + 5 * MIN)).length, 0);
  assert.deepEqual((await releaseDue(noon + 40 * MIN)).map((a) => a.slug), ["a"]);
  assert.equal((await status()).a, "published");
});
