import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import sharp from "sharp";
import { photoCredit, type Article } from "../src/lib/news/types";
import { startServer } from "./helpers";

const picture = await sharp({ create: { width: 1280, height: 853, channels: 3, background: "#336699" } }).jpeg().toBuffer();
let query = "";
let subject = "";
let choice = 1;
let searchStatus = 200;
/** How many times the search says it is busy, in the way the real one does. */
let busy = 0;
let drawn = 0;
let asked: { path: string; agent?: string }[] = [];
const page = (index: number, over: { license?: string; artist?: string; restrictions?: string; width?: number; height?: number; mime?: string; host?: string } = {}) => ({
  index, title: `File:Bridge ${index}.jpg`,
  imageinfo: [{
    width: over.width ?? 3000, height: over.height ?? 2000, mime: over.mime ?? "image/jpeg", thumburl: `${srv.url}/photo.jpg`, descriptionurl: `https://${over.host ?? "commons"}.wikimedia.org/wiki/File:Bridge_${index}.jpg`,
    extmetadata: {
      LicenseShortName: { value: over.license ?? "CC BY-SA 4.0" }, LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" },
      Artist: { value: over.artist ?? '<a href="x">Ann &amp; Co</a>' }, Restrictions: { value: over.restrictions ?? "" },
    },
  }],
});
let pages: ReturnType<typeof page>[] = [];
let articlePages: ReturnType<typeof page>[] = [];
const srv = await startServer((req, res, body) => {
  if (req.url?.startsWith("/photo.jpg")) return res.end(picture);
  res.setHeader("content-type", "application/json");
  if (req.url?.startsWith("/commons") || req.url?.startsWith("/wikipedia")) {
    asked.push({ path: req.url, agent: req.headers["user-agent"] });
    res.setHeader("retry-after", "0");
    if (req.url.startsWith("/wikipedia")) return res.end(JSON.stringify({ query: { pages: articlePages } }));
    if (busy-- > 0) return res.end(JSON.stringify({ error: { code: "cirrussearch-too-busy-error", info: "Search is currently too busy." } }));
    res.statusCode = searchStatus;
    return res.end(JSON.stringify({ query: { pages } }));
  }
  if (req.url?.endsWith("/images")) {
    drawn++;
    return res.end(JSON.stringify({ data: [{ b64_json: picture.toString("base64") }] }));
  }
  const answer = body.includes("photo editor") ? { number: choice } : { suitable: true, scene: "A bridge", photo_query: query, photo_article: subject };
  res.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(answer) } }] }));
});
Object.assign(process.env, {
  OPENROUTER_API_KEY: "or-test", OPENROUTER_BASE_URL: srv.url, NEWS_AI: "auto", NEWS_COVERS: "", NEWS_PHOTOS: "", NEWS_PHOTO_API: `${srv.url}/commons`, NEWS_PHOTO_ARTICLE_API: `${srv.url}/wikipedia`, NEWS_COVERS_PER_DAY: "40",
  NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-photos-test-")), SUPABASE_SERVICE_ROLE_KEY: "", TELEGRAM_BOT_TOKEN: "",
});
const { publishArticle } = await import("../src/lib/news/publish");
const { getStore } = await import("../src/lib/news/store");
const { usablePhotos } = await import("../src/lib/news/photos");
after(() => srv.server.close());

let n = 0;
const publish = async (): Promise<Article> => {
  const key = `story-${n++}`;
  const a = await getStore().insertArticle({
    slug: key, locale: "ru", title: key, lead: "", body: [], category: "tech", tags: [], sources: [], imageUrl: null, imageCredit: null,
    status: "queued", aiGenerated: true, importance: 3, storyKey: key, publishedAt: new Date().toISOString(), verification: null,
  });
  await publishArticle(a.id);
  return (await getStore().getArticleById(a.id))!;
};
beforeEach(() => {
  query = "bridge";
  subject = "";
  choice = 1;
  searchStatus = 200;
  busy = 0;
  drawn = 0;
  asked = [];
  pages = [page(1), page(2)];
  articlePages = [];
});

test("only photos that a site with advertising may use", () => {
  const list = [
    page(1), page(2, { license: "CC BY-NC 2.0" }), page(3, { license: "Fair use" }), page(4, { artist: "" }), page(5, { restrictions: "personality" }),
    page(6, { width: 800, height: 533 }), page(7, { width: 2000, height: 3000 }), page(8, { mime: "image/svg+xml" }), page(9, { license: "Public domain", artist: "" }), page(10, { license: "GFDL" }), page(11), page(12, { host: "en" }),
  ];
  const used = new Set(["https://commons.wikimedia.org/wiki/File:Bridge_11.jpg"]);
  assert.deepEqual(usablePhotos(list, used).map((p) => p.credit.page.match(/_(\d+)/)?.[1]), ["1", "9"]);
});

test("a fitting photo goes out uncropped with its author and licence, and is not used twice", async () => {
  const first = await publish();
  assert.deepEqual(photoCredit(first.imageCredit), {
    author: "Ann & Co", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Bridge_1.jpg",
  });
  const meta = await sharp(Buffer.from(first.imageUrl!.split(",")[1], "base64")).metadata();
  assert.deepEqual([meta.width, meta.height, drawn], [1280, 853, 0]);
  assert.match(photoCredit((await publish()).imageCredit)!.page, /Bridge_2/);
  assert.equal((await publish()).imageCredit, "ai");
});

test("without a fitting photo, or when the library refuses, the cover is drawn", async () => {
  pages = [page(21)];
  choice = 0;
  assert.equal((await publish()).imageCredit, "ai");
  choice = 1;
  searchStatus = 429;
  assert.equal((await publish()).imageCredit, "ai");
  assert.equal(drawn, 2);
});

test("a busy search is asked once more, under the site's own name", async () => {
  pages = [page(31)];
  busy = 1;
  assert.match(photoCredit((await publish()).imageCredit)!.page, /Bridge_31/);
  assert.equal(asked.length, 2);
  for (const { agent } of asked) assert.match(agent!, /^NewsCoverBot\/\d\.\d \(\+http/);
});

test("while the search is down, the pictures of the Wikipedia article serve", async () => {
  subject = "Golden Gate Bridge";
  articlePages = [page(41, { mime: "image/svg+xml" }), page(42)];
  busy = 2;
  assert.match(photoCredit((await publish()).imageCredit)!.page, /Bridge_42/);
  const article = new URL(asked.find((a) => a.path.startsWith("/wikipedia"))!.path, srv.url).searchParams;
  assert.deepEqual([article.get("generator"), article.get("titles")], ["images", "Golden Gate Bridge"]);
  assert.equal(drawn, 0);
});
