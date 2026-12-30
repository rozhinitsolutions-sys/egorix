import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { formatNumber, formatShortTime, relativeTime } from "../src/lib/news/intl";
import { movedPage, pageNumber } from "../src/lib/news/paging";

test("old addresses of the second page and further lead to the new ones", () => {
  const moved = (address: string) => movedPage(`https://site.example${address}`)?.href.replace("https://site.example", "") ?? null;
  assert.equal(moved("/ru/news?page=2"), "/ru/news/page/2");
  assert.equal(moved("/kk/news/category/economy?page=13&utm_source=tg"), "/kk/news/category/economy/page/13?utm_source=tg");
  assert.equal(moved("/ru/news?page=1"), "/ru/news");
  assert.equal(moved("/ru/news?page=https://evil.example"), "/ru/news");
  for (const other of ["/ru/news", "/ru/news/page/2", "/ru/news/some-article?page=2", "/ru/news/admin?page=2", "/ru?page=2"]) assert.equal(moved(other), null, other);
});

test("a page number has one spelling and starts from two", () => {
  assert.equal(pageNumber("2"), 2);
  for (const wrong of ["1", "0", "02", "-2", "2.5", "2e1", "abc", "", "10000"]) assert.equal(pageNumber(wrong), null, wrong);
});

test("fresh news says how long ago it came out, older news gives its date", () => {
  const now = Date.parse("2026-12-25T12:00:00Z");
  const ago = (minutes: number, locale = "ru") => relativeTime(new Date(now - minutes * 60_000).toISOString(), locale, now);
  assert.deepEqual([ago(0), ago(5), ago(60), ago(150)], ["1 минуту назад", "5 минут назад", "1 час назад", "3 часа назад"]);
  assert.deepEqual([ago(5, "kk"), ago(120, "kk"), ago(5, "en")], ["5 минут бұрын", "2 сағат бұрын", "5 minutes ago"]);
  assert.equal(ago(24 * 60), null);
  assert.equal(ago(-3), null, "a clock that is behind");
});

test("Kazakh does not depend on what the browser knows", () => {
  assert.equal(formatNumber(1234.5, "kk"), formatNumber(1234.5, "ru"));
  assert.equal(formatShortTime("2026-12-25T14:40:00Z", "kk", "Asia/Almaty"), "25.12, 19:40");
});

test("every news page for readers is kept ready", async () => {
  const root = new URL("../src/app/[locale]/news/", import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith("page.tsx"));
  // The search reads its query, and the editor must see things as they are. A build does not notice a mistake here.
  const pages = files.filter((f) => !/\b(search|admin)\b/.test(f));
  assert.ok(pages.length > 15 && pages.length < files.length);
  for (const page of pages) {
    const code = await readFile(new URL(page, root), "utf8");
    assert.match(code, /export (const|(async )?function) generateStaticParams/, `${page} would be built anew for every reader`);
    assert.match(code, /setRequestLocale\(locale\)/, `${page} would fail: a kept page cannot read the language from the request`);
  }
});
