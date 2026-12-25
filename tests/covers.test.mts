import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import sharp from "sharp";
import type { Article } from "../src/lib/news/types";
import { startServer } from "./helpers";

const png = (await sharp({ create: { width: 1024, height: 1024, channels: 3, background: "#cc3300" } }).png().toBuffer()).toString("base64");
let scene: object;
let imageStatus: number[];
let images: Record<string, string>[];
const srv = await startServer((req, res, body) => {
  res.setHeader("content-type", "application/json");
  if (req.url?.endsWith("/images")) {
    images.push(JSON.parse(body));
    res.statusCode = imageStatus.shift() ?? 200;
    return res.end(JSON.stringify(res.statusCode === 200 ? { data: [{ b64_json: png }] } : { error: { message: "no" } }));
  }
  res.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(scene) } }] }));
});
Object.assign(process.env, {
  OPENROUTER_API_KEY: "or-test", OPENROUTER_BASE_URL: srv.url, NEWS_AI: "auto", NEWS_COVERS: "", NEWS_PHOTOS: "false", NEWS_COVER_MODEL: "", NEWS_COVERS_PER_DAY: "3",
  NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-covers-test-")), SUPABASE_SERVICE_ROLE_KEY: "", TELEGRAM_BOT_TOKEN: "",
});
const { publishArticle } = await import("../src/lib/news/publish");
const { getStore } = await import("../src/lib/news/store");

const add = (key: string, locale = "ru"): Promise<Article> =>
  getStore().insertArticle({
    slug: `${key}-${locale}`, locale, title: key, lead: "", body: [], category: "tech", tags: [], sources: [], imageUrl: null, imageCredit: null,
    status: "queued", aiGenerated: true, importance: 3, storyKey: key, publishedAt: new Date().toISOString(), verification: null,
  });
const publish = async (a: Article) => {
  await publishArticle(a.id);
  return (await getStore().getArticleById(a.id))!;
};

beforeEach(() => {
  scene = { suitable: true, scene: "A rocket over the sea", photo_query: "", photo_article: "" };
  imageStatus = [];
  images = [];
});
after(() => srv.server.close());

test("an article goes out with a 16:9 JPEG marked as AI; languages share it", async () => {
  const [ru, en] = [await add("rocket"), await add("rocket", "en")];
  const out = await publish(ru);
  assert.equal(out.status, "published");
  assert.equal(out.imageCredit, "ai");
  const meta = await sharp(Buffer.from(out.imageUrl!.split(",")[1], "base64")).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ["jpeg", 1280, 720]);
  assert.equal(images[0].model, "recraft/recraft-v4.1-flash");
  assert.match(images[0].prompt, /rocket over the sea[\s\S]*No text/);
  assert.equal((await publish(en)).imageUrl, out.imageUrl);
  assert.equal(images.length, 1);
});

test("a model that does not take the size is asked without it", async () => {
  imageStatus = [400];
  assert.equal((await publish(await add("chip"))).imageCredit, "ai");
  assert.equal(images[1].aspect_ratio, undefined);
});

test("a tragedy gets no picture, and a failed picture does not stop the news", async () => {
  // Two AI covers were made for "rocket", one for "chip": lift the limit for this check.
  const { newsConfig } = await import("../src/lib/news/config");
  Object.assign(newsConfig.covers, { maxPerDay: 10 });
  scene = { suitable: false, scene: "", photo_query: "", photo_article: "" };
  const sad = await publish(await add("crash"));
  assert.deepEqual([sad.status, sad.imageUrl, images.length], ["published", null, 0]);
  scene = { suitable: true, scene: "A bridge", photo_query: "", photo_article: "" };
  imageStatus = [402];
  const failed = await publish(await add("bridge"));
  assert.deepEqual([failed.status, failed.imageUrl], ["published", null]);
});

test("the daily limit stops new pictures", async () => {
  const { newsConfig } = await import("../src/lib/news/config");
  Object.assign(newsConfig.covers, { maxPerDay: 3 });
  assert.equal((await publish(await add("late"))).status, "published");
  assert.equal(images.length, 0);
});
