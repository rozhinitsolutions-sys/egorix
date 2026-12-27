import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange } from "../src/lib/news/arrange";
import { INSIDERS, parseGithub, parseHackerNews, parseHeadlines, parseModels, parseTrends } from "../src/lib/news/ideas";
import { ownHours, WORK_ITEMS, WORK_SOURCES, workRows, workTime } from "../src/lib/news/work-hours";

test("hours of work follow from the price and the median wage", () => {
  const phone = workRows(undefined).find((r) => r.id === "iphone")!;
  assert.equal(Math.round(phone.kzHours), 421);
  assert.equal(Math.round(phone.usHours!), 39);
  assert.equal(Math.round(ownHours(300_000, 300_000)), 165);
  assert.deepEqual(workTime(0.65), { unit: "minutes", value: 39 });
  assert.deepEqual(workTime(4.951), { unit: "hours", value: 5 });
  assert.deepEqual(workTime(421.2), { unit: "hours", value: 421 });
});

test("a service priced in dollars appears only when the rate is known", () => {
  assert.ok(!workRows(undefined).some((r) => r.id === "claude-pro"));
  assert.equal(workRows(456.73).find((r) => r.id === "claude-pro")!.price, 9130);
  for (const i of WORK_ITEMS) assert.ok((i.kzt || i.usd) && i.source.url.startsWith("https://"), i.id);
  for (const s of WORK_SOURCES) assert.ok(s.url.startsWith("https://"));
});

test("the grid has no holes: neighbours are of one kind and the odd story is wide", () => {
  const of = (s: string) => [...s].map((c, i) => ({ id: i, imageUrl: c === "p" ? "x" : null }));
  for (const s of ["", "p", "t", "pt", "ptpt", "ptt", "tppptt"]) {
    const out = arrange(of(s));
    assert.equal(out.length, s.length);
    const narrow = out.filter((o) => !o.wide);
    assert.equal(narrow.length % 2, 0);
    for (let i = 0; i < narrow.length; i += 2) assert.equal(narrow[i].article.imageUrl, narrow[i + 1].article.imageUrl);
  }
  assert.deepEqual(arrange(of("ptpt")).map((o) => o.article.id), [0, 2, 1, 3]);
});

test("signals are read, and links that are not web addresses are dropped", () => {
  const trends = parseTrends(`<rss><channel><item><title>жер сілкінісі</title><ht:approx_traffic>2000+</ht:approx_traffic><ht:news_item><ht:news_item_title>Новость</ht:news_item_title><ht:news_item_url>https://a.kz/1</ht:news_item_url></ht:news_item></item><item><title>курс</title></item></channel></rss>`);
  assert.equal(trends[0].url, "https://a.kz/1");
  assert.equal(trends[0].note, "Новость");
  assert.match(trends[1].url, /^https:\/\/trends\.google\.com\//);
  const hn = parseHackerNews({ hits: [{ objectID: "1", title: "A", url: "javascript:alert(1)", points: 5 }, { objectID: "2", title: "B", points: 9 }] });
  assert.deepEqual(hn.map((i) => i.url), ["https://news.ycombinator.com/item?id=2", "https://news.ycombinator.com/item?id=1"]);
  assert.equal(parseGithub({ items: [{ full_name: "a/b", html_url: "javascript:1" }] }).length, 0);
  assert.deepEqual(parseGithub({ items: [{ full_name: "a/codex-jailbreak", html_url: "https://github.com/a/b" }, { full_name: "a/ok", html_url: "https://github.com/a/ok" }] }).map((i) => i.title), ["a/ok"]);
  assert.equal(parseModels([{ id: "a/b", likes: 3 }])[0].url, "https://huggingface.co/a/b");
  assert.deepEqual([parseTrends("<rss/>"), parseHackerNews({}), parseGithub({}), parseModels(null)], [[], [], [], []]);
});

test("leak feeds give headlines with safe links", () => {
  const feed = `<rss><channel><item><title>Google &amp;amp; OpenAI</title><link>https://a.com/1</link><pubDate>Sat, 26 Dec 2026 20:00:00 GMT</pubDate></item><item><title>x</title><link>javascript:1</link></item></channel></rss>`;
  const ideas = parseHeadlines(feed);
  assert.equal(ideas.length, 1);
  assert.equal(ideas[0].title, "Google & OpenAI");
  assert.match(ideas[0].score, /27 декабря/);
  assert.deepEqual(parseHeadlines("<rss/>"), []);
  assert.equal(new Set(INSIDERS.map((p) => p.name)).size, INSIDERS.length);
});

test("reader pages do not say that AI prepares the site", async () => {
  for (const l of ["ru", "kk", "en"]) {
    const news = (await import(`../src/messages/${l}.json`, { with: { type: "json" } })).default.News;
    const notes = [news.correction, news.illustration, news.guides.note, news.radar.note, news.ai.note].join(" ");
    assert.doesNotMatch(notes, /ИИ|ЖИ|\bAI\b/);
  }
});
