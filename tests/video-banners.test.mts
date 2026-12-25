import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { Banner, NewBanner, RawItem } from "../src/lib/news/types";

Object.assign(process.env, { NEWS_TIMEZONE: "Asia/Almaty", NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-banners-test-")), SUPABASE_SERVICE_ROLE_KEY: "" });
const { getVideos, parseChannel, videoIdFrom } = await import("../src/lib/news/videos");
const { bannersFor, isRunning, siteDate } = await import("../src/lib/news/banners");
const { getStore } = await import("../src/lib/news/store");
const { ownersCount } = await import("../src/lib/news/ingest/verify");
const { DEFAULT_SOURCES, ownerByName } = await import("../src/lib/news/sources");

const entry = (id: string, title: string, kind = "watch?v=") =>
  `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><link rel="alternate" href="https://www.youtube.com/${kind}${id}"/><published>2026-12-23T10:00:00+00:00</published></entry>`;
const feed = (name: string, body: string) => `<?xml version="1.0"?><feed xmlns:yt="x" xmlns="y"><title>${name}</title>${body}</feed>`;

test("a channel feed gives wide videos; a channel under another name is refused", () => {
  const xml = feed("NASA", entry("aaaaaaaaaaa", "Launch &amp; landing") + entry("bbbbbbbbbbb", "Short", "shorts/"));
  assert.deepEqual(parseChannel(xml, /^NASA/).map((v) => [v.id, v.title, v.channel]), [["aaaaaaaaaaa", "Launch & landing", "NASA"]]);
  assert.throws(() => parseChannel(xml, /^BBC/), /unexpected channel/);
});

test("a channel whose feed fails is not asked on every page and keeps its last videos", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-23T12:00:00Z") });
  t.mock.method(console, "error", () => undefined);
  let nasaWorks = true;
  let asked = 0;
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (!url.includes("UCLA_DiR1FfKNvjuUpBHmylQ")) return new Response("", { status: 404 });
    asked++;
    return nasaWorks ? new Response(feed("NASA", entry("aaaaaaaaaaa", "Launch"))) : new Response("", { status: 503 });
  });
  const ids = async () => (await getVideos()).map((v) => v.id);
  assert.deepEqual(await ids(), ["aaaaaaaaaaa"]);
  nasaWorks = false;
  assert.deepEqual([await ids(), await ids(), await ids()], [["aaaaaaaaaaa"], ["aaaaaaaaaaa"], ["aaaaaaaaaaa"]]);
  assert.equal(asked, 2);
  t.mock.timers.setTime(Date.parse("2026-12-23T12:31:00Z"));
  await ids();
  assert.equal(asked, 3);
});

test("only real YouTube links give a video", () => {
  for (const ok of ["https://youtu.be/aaaaaaaaaaa?t=5", "https://www.youtube.com/watch?v=aaaaaaaaaaa&x=1", "https://m.youtube.com/live/aaaaaaaaaaa"]) assert.equal(videoIdFrom(ok), "aaaaaaaaaaa", ok);
  for (const bad of ["", "aaaaaaaaaaa", "https://evil.example/watch?v=aaaaaaaaaaa", "https://youtube.com.evil.example/embed/aaaaaaaaaaa", 'https://youtu.be/"onload="x']) assert.equal(videoIdFrom(bad), null, bad);
});

const banner: NewBanner = { slot: "top", advertiser: "Test", link: "https://example.com", imageUrl: "x", active: true, startsOn: null, endsOn: null };

test("a banner runs on its first and last day in the site's time zone", () => {
  assert.equal(siteDate(Date.parse("2026-12-23T19:30:00Z")), "2026-12-24");
  const b = { ...banner, startsOn: "2026-12-20", endsOn: "2026-12-24" } as Banner;
  assert.deepEqual(["2026-12-19", "2026-12-20", "2026-12-24", "2026-12-25"].map((d) => isRunning(b, d)), [false, true, true, false]);
  assert.equal(isRunning({ ...b, active: false }, "2026-12-22"), false);
});

test("a place gets the banners of today and tomorrow, and views and clicks are counted apart", async () => {
  const store = getStore();
  const shown = await store.addBanner(banner);
  const inDays = (n: number) => siteDate(Date.now() + n * 86_400_000);
  const tomorrow = await store.addBanner({ ...banner, startsOn: inDays(1) });
  await store.addBanner({ ...banner, startsOn: inDays(3) });
  await store.addBanner({ ...banner, endsOn: "2020-01-01" });
  await store.addBanner({ ...banner, slot: "sidebar" });
  assert.deepEqual((await bannersFor("top")).map((b) => b.id).sort(), [shown.id, tomorrow.id].sort());
  await Promise.all([store.countBanner(shown.id, "view"), store.countBanner(shown.id, "view"), store.countBanner(shown.id, "click")]);
  const b = (await bannersFor("top")).find((x) => x.id === shown.id)!;
  assert.deepEqual([b.views, b.clicks], [2, 1]);
});

test("state media of Kazakhstan are one voice, and so are the languages of one newsroom", () => {
  const items = (...ids: string[]) => ids.map((id) => ({ owner: ownerOf(id) }) as RawItem);
  const ownerOf = (id: string) => {
    const s = DEFAULT_SOURCES.find((x) => x.id === id)!;
    return s.owner ?? s.outlet ?? s.id;
  };
  assert.equal(ownersCount(items("inform", "egemen", "astanatimes")), 1);
  assert.equal(ownersCount(items("azattyq-ru", "azattyq-kk")), 1);
  assert.equal(ownersCount(items("inform", "vlast")), 2);
  assert.equal(ownerByName("Казинформ"), ownerByName("Egemen Qazaqstan"));
});
