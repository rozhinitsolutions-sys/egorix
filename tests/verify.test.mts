import assert from "node:assert/strict";
import { test } from "node:test";
import type { FactCheck } from "../src/lib/news/ingest/factcheck";
import type { RawItem } from "../src/lib/news/types";
import { checkAnswer } from "./helpers";

const { fraudSigns, isForeignLink } = await import("../src/lib/news/ingest/fraud");
const { decide, independentVoices, isHighRisk, shouldWait } = await import("../src/lib/news/ingest/verify");
const { unknownNumbers } = await import("../src/lib/news/ingest/factcheck");
const { balance, selectStories } = await import("../src/lib/news/ingest/desk");
const { clusterItems } = await import("../src/lib/news/ingest/cluster");

let n = 0;
const item = (over: Partial<RawItem>): RawItem => ({
  sourceId: `s${++n}`,
  sourceName: `Source ${n}`,
  url: `https://s${n}.example/a`,
  title: "В городе открыли новую библиотеку",
  summary: "",
  content: "",
  imageUrl: null,
  publishedAt: new Date(Date.now() - 3_600_000).toISOString(),
  defaultCategory: "kazakhstan",
  weight: 2,
  outlet: `s${n}`,
  owner: `s${n}`,
  official: false,
  foreignLink: false,
  ...over,
});
const check = (over: object = {}) => checkAnswer(over) as FactCheck;
const wire = "Министерство сообщило, что новая линия метро откроется в декабре и свяжет центр города с аэропортом за двадцать минут.";
const own = "Поезда по новой ветке пойдут до конца года, рассказали нашему корреспонденту строители на станции.";

test("fraud signs: scams are caught, ordinary news is not", () => {
  assert.ok(fraudSigns("Переведите на 0x52908400098527886E0F7030069857D2E4169EE7 сейчас").hard.length);
  assert.ok(fraudSigns("Введите промокод KAZ2026 при регистрации").hard.length);
  assert.ok(fraudSigns("Гарантированный доход каждому участнику").soft.length);
  assert.ok(fraudSigns("Зарабатывайте от 50 000 тенге в день на новой платформе").soft.length);
  for (const ok of [wire, own, "Нацбанк сохранил базовую ставку на уровне 18% годовых.", "Доход бюджета вырос на 5% за год."]) {
    assert.deepEqual(fraudSigns(ok), { hard: [], soft: [] }, ok);
  }
});

test("a link to a stranger's site is noticed, subdomains and listed domains are fine", () => {
  assert.equal(isForeignLink("https://bonus-kz.top/x", "https://tengrinews.kz/news.rss"), true);
  assert.equal(isForeignLink("https://sport.tengrinews.kz/x", "https://tengrinews.kz/news.rss"), false);
  assert.equal(isForeignLink("https://www.bbc.com/russian/x", "https://feeds.bbci.co.uk/russian/rss.xml", ["bbc.com"]), false);
});

test("reprints of one text count as one source", () => {
  assert.equal(independentVoices([wire, `КазТАГ. ${wire}`]), 1);
  assert.equal(independentVoices([wire, own]), 2);
});

test("serious claims need a second outlet or an official source", () => {
  assert.equal(isHighRisk("Главу банка задержали"), true);
  assert.equal(isHighRisk("Умеренный рост цен"), false);
  const title = "Директора завода задержали по подозрению во взятке";
  const one = [item({ title })];
  assert.deepEqual(decide({ items: one, texts: [own], check: null, sensitive: false }).holds, ["single_source"]);
  assert.deepEqual(decide({ items: [item({ title, official: true })], texts: [own], check: null, sensitive: false }).holds, []);
  assert.deepEqual(decide({ items: [item({ title }), item({ title })], texts: [own, wire], check: null, sensitive: false }).holds, []);
  const [story] = clusterItems(one);
  assert.equal(shouldWait(story, Date.now()), true);
  assert.equal(shouldWait(story, Date.now() + 7 * 3_600_000), false, "after the wait the editor gets it");
});

test("the checker's findings hold a story", () => {
  const items = [item({}), item({})];
  const holds = (c: FactCheck | "failed") => decide({ items, texts: [own, wire], check: c, sensitive: false }).holds;
  assert.deepEqual(holds(check({ independent_sources: 2 })), []);
  assert.deepEqual(holds("failed"), ["check_failed"]);
  assert.deepEqual(holds(check({ independent_sources: 2, fraud_risk: "possible", fraud_reason: "реклама" })), ["fraud"]);
  assert.deepEqual(holds(check({ independent_sources: 1, high_risk: true })), ["single_source"]);
  assert.deepEqual(holds(check({ independent_sources: 2, same_event: false })), ["mixed_events"]);
});

test("numbers missing from the reports are pointed out", () => {
  assert.deepEqual(unknownNumbers("Построят 1 200 домов за 45 млрд", "построят 1200 домов за 54 млрд"), ["45"]);
});

test("without AI the desk drops junk and puts important confirmed news first", async () => {
  const stories = clusterItems([
    item({ title: "Гороскоп на завтра для всех знаков" }),
    item({ title: "Выставка кошек пройдёт в субботу", publishedAt: new Date().toISOString() }),
    item({ title: "Правительство повысило пенсии и пособия с января", summary: wire }),
    item({ title: "Пенсии и пособия повысило правительство с января", summary: own }),
  ]);
  const { picked, rejected } = await selectStories(stories, [], { useAi: false, now: Date.now(), onError: assert.fail });
  assert.match(picked[0].items[0].title, /енсии/);
  assert.equal(picked.length, 2);
  assert.equal(rejected[0].reason, "гороскопы и приметы");
});

test("one topic does not fill the whole page, unless it is technology", () => {
  const make = (defaultCategory: RawItem["defaultCategory"], title: string) => ({ story: clusterItems([item({ defaultCategory, title })])[0] });
  const picked = balance([make("world", "а"), make("world", "б"), make("world", "в"), make("economy", "г")], 4);
  assert.deepEqual(picked.map((p) => p.story.items[0].defaultCategory), ["world", "world", "economy", "world"]);
  const field = balance([make("tech", "а"), make("tech", "б"), make("tech", "в"), make("economy", "г")], 3);
  assert.ok(field.every((p) => p.story.items[0].defaultCategory === "tech"));
});
