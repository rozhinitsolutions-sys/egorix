import assert from "node:assert/strict";
import { test } from "node:test";
import { best, hits, queryStems, SEARCH_DOCS } from "../src/lib/news/search";

const find = (q: string) => best(SEARCH_DOCS, queryStems(q), (d) => ({ title: d.title, text: `${d.text} ${d.more ?? ""}` }), 5).map((d) => d.title);

test("other endings and ё do not get in the way", () => {
  assert.deepEqual(hits(queryStems("договора"), "Проверить договор", ""), [3]);
  assert.deepEqual(hits(queryStems("расчет"), "", "Расчёт зарплаты"), [1]);
  assert.deepEqual(hits(queryStems("договор видео"), "Проверить договор", ""), [3, 0]);
});

test("a query leaves only letters and digits", () => {
  assert.deepEqual(queryStems("a%,title.eq.(x)*"), ["title", "eq", "x"]);
  assert.deepEqual(queryStems("  ,.% "), []);
  assert.deepEqual(find(" "), []);
});

test("people find what the site has", () => {
  assert.equal(find("проверить договор")[0], "Понять договор перед подписью");
  assert.equal(find("starlink")[0].includes("Starlink"), true);
  assert.equal(find("deepl")[0], "DeepL");
  assert.ok(find("бесплатная нейросеть для видео").length > 0);
  assert.ok(find("зарплата").length > 0);
});
