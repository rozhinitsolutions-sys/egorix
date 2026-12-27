import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import sharp from "sharp";
import { photoCredit, type Article } from "../src/lib/news/types";
import { startServer } from "./helpers";

const picture = await sharp({ create: { width: 1280, height: 853, channels: 3, background: "#336699" } }).jpeg().toBuffer();
let subjects: string[] = [];
let asked: URLSearchParams[] = [];
let choice = 1;
let searchStatus = 200;
let drawn = 0;
let libraryError = false;
let offered = "";
const page = (index: number, over: { license?: string; artist?: string; restrictions?: string; width?: number; height?: number; mime?: string; repository?: string } = {}) => ({
  title: `File:Bridge ${index}.jpg`, imagerepository: over.repository ?? "shared",
  imageinfo: [{
    width: over.width ?? 3000, height: over.height ?? 2000, mime: over.mime ?? "image/jpeg", thumburl: `${srv.url}/photo.jpg`, descriptionurl: `https://commons.wikimedia.org/wiki/File:Bridge_${index}.jpg`,
    extmetadata: {
      LicenseShortName: { value: over.license ?? "CC BY-SA 4.0" }, LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" },
      Artist: { value: over.artist ?? '<a href="x">Ann &amp; Co</a>' }, Restrictions: { value: over.restrictions ?? "" },
    },
  }],
});
/** The main pictures of the articles and the other pictures of the first article. */
let main: ReturnType<typeof page>[] = [];
let others: ReturnType<typeof page>[] = [];
const srv = await startServer((req, res, body) => {
  if (req.url?.startsWith("/photo.jpg")) return res.end(picture);
  res.setHeader("content-type", "application/json");
  if (req.url?.startsWith("/wiki")) {
    const params = new URL(req.url, srv.url).searchParams;
    asked.push(params);
    const pages = params.get("prop") === "pageimages" ? main.map((p) => ({ title: "Bridge", pageimage: p.title.replace("File:", "") })) : params.has("generator") ? others : main;
    res.statusCode = searchStatus;
    return res.end(JSON.stringify(libraryError ? { error: { code: "ratelimited", info: "slow down" } } : { query: { pages } }));
  }
  if (req.url?.endsWith("/images")) {
    drawn++;
    return res.end(JSON.stringify({ data: [{ b64_json: picture.toString("base64") }] }));
  }
  if (body.includes("You are the photo editor")) offered = body;
  const answer = body.includes("You are the photo editor") ? { number: choice } : { suitable: true, scene: "A bridge", photo_subjects: subjects };
  res.end(JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(answer) } }] }));
});
Object.assign(process.env, {
  OPENROUTER_API_KEY: "or-test", OPENROUTER_BASE_URL: srv.url, NEWS_AI: "auto", NEWS_COVERS: "", NEWS_PHOTOS: "", NEWS_PHOTO_API: `${srv.url}/wiki`, NEWS_COVERS_PER_DAY: "40",
  NEWS_DATA_DIR: await mkdtemp(path.join(tmpdir(), "news-photos-test-")), SUPABASE_SERVICE_ROLE_KEY: "", TELEGRAM_BOT_TOKEN: "",
});
const { publishArticle } = await import("../src/lib/news/publish");
const { replaceDrawing } = await import("../src/lib/news/covers");
const { newsConfig } = await import("../src/lib/news/config");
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
  subjects = ["Golden Gate Bridge", "Bridge"];
  asked = [];
  choice = 1;
  searchStatus = 200;
  drawn = 0;
  libraryError = false;
  main = [page(1)];
  others = [page(2), page(1)];
});

test("only photos that a site with advertising may use", () => {
  const list = [
    page(1), page(2, { license: "CC BY-NC 2.0" }), page(3, { license: "Fair use" }), page(4, { artist: "" }), page(5, { restrictions: "personality" }),
    page(6, { width: 800, height: 533 }), page(7, { width: 2000, height: 3000 }), page(8, { mime: "image/svg+xml" }), page(9, { license: "Public domain", artist: "" }), page(10, { license: "GFDL" }), page(11), page(12, { repository: "local" }), page(1),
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
  assert.deepEqual(asked.map((p) => p.get("titles")), ["Golden Gate Bridge|Bridge", "File:Bridge 1.jpg", "Golden Gate Bridge"]);
  assert.match(offered, /1\. Bridge: Bridge 1\..*2\. Bridge 2\./);
  assert.match(photoCredit((await publish()).imageCredit)!.page, /Bridge_2/);
  assert.equal((await publish()).imageCredit, "ai");
});

test("without a fitting photo, or when the library refuses, the cover is drawn", async () => {
  main = [page(21)];
  others = [];
  choice = 0;
  assert.equal((await publish()).imageCredit, "ai");
  choice = 1;
  searchStatus = 429;
  assert.equal((await publish()).imageCredit, "ai");
  searchStatus = 200;
  libraryError = true;
  assert.equal((await publish()).imageCredit, "ai");
  assert.equal(drawn, 3);
  // A story about a decision or a person has no thing to photograph.
  libraryError = false;
  subjects = [];
  asked = [];
  assert.equal((await publish()).imageCredit, "ai");
  assert.equal(asked.length, 0);
});

test("drawings already published give way to photos, or to no picture, one at a time", async () => {
  main = [];
  others = [];
  const a = await publish();
  assert.equal(a.imageCredit, "ai");
  assert.equal(await replaceDrawing(), false);
  Object.assign(newsConfig.covers, { maxPerDay: 0 });
  drawn = 0;
  let photo = 60;
  for (let i = 0; i < 20; i++) {
    main = i % 2 ? [] : [page(photo++)];
    if (!(await replaceDrawing())) break;
  }
  assert.equal(await replaceDrawing(), false);
  const all = await getStore().listArticles({ status: "published", limit: 200 });
  assert.ok(all.every((x) => x.imageCredit !== "ai"));
  assert.ok(all.some((x) => x.imageUrl === null));
  assert.ok(all.some((x) => photoCredit(x.imageCredit)?.page.includes("Bridge_6")));
  assert.equal(drawn, 0);
});
