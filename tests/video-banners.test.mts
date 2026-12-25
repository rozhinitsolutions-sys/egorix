import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { Banner, NewBanner, RawItem } from "../src/lib/news/types";

Object.assign(process.env, { NEWS_TIMEZONE: "Asia/Almaty", NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-banners-test-")), SUPABASE_SERVICE_ROLE_KEY: "" });
const { parseChannel, videoIdFrom } = await import("../src/lib/news/videos");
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
  const uploads = feed("Uploads from NASA", `<author><name>NASA</name></author>${entry("ccccccccccc", "Launch")}`);
  assert.equal(parseChannel(uploads, /^NASA/)[0].channel, "NASA");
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

test("only running banners of the place are shown, and views and clicks are counted apart", async () => {
  const store = getStore();
  const shown = await store.addBanner(banner);
  await store.addBanner({ ...banner, endsOn: "2020-01-01" });
  await store.addBanner({ ...banner, slot: "sidebar" });
  assert.deepEqual((await bannersFor("top")).map((b) => b.id), [shown.id]);
  await Promise.all([store.countBanner(shown.id, "view"), store.countBanner(shown.id, "view"), store.countBanner(shown.id, "click")]);
  const [b] = await bannersFor("top");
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
