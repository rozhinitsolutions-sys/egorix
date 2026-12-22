import assert from "node:assert/strict";
import { test } from "node:test";
import { canonicalUrl, isSameStory, slugify, stripHtml, titleTokens, truncate } from "../src/lib/news/text";

test("slugify transliterates Russian and Kazakh", () => {
  assert.equal(slugify("Правительство утвердило бюджет на 2027 год"), "pravitelstvo-utverdilo-byudzhet-na-2027-god");
  assert.equal(slugify("Қазақстан өңірлері"), "qazaqstan-onirleri");
  assert.equal(slugify("!!!"), "news");
  assert.ok(slugify("очень ".repeat(40)).length <= 80);
});

test("same story detection ignores word endings and stopwords", () => {
  const a = titleTokens("Правительство утвердило новый бюджет на 2027 год");
  const b = titleTokens("Правительство Казахстана утвердило бюджет на 2027 год");
  const c = titleTokens("В Астане прошёл международный турнир по шахматам");
  assert.ok(isSameStory(a, b));
  assert.ok(!isSameStory(a, c));
});

test("truncate cuts at a sentence or word", () => {
  assert.equal(truncate("Первое предложение. Второе предложение длинное.", 30), "Первое предложение.");
  assert.ok(truncate("слово ".repeat(50), 40).endsWith("…"));
});

test("canonicalUrl drops tracking parameters and fragments", () => {
  assert.equal(canonicalUrl("https://a.kz/news/1/?utm_source=x&id=5#top"), "https://a.kz/news/1/?id=5");
  assert.equal(canonicalUrl("https://a.kz/news/1/"), "https://a.kz/news/1");
});

test("stripHtml keeps paragraphs and decodes entities", () => {
  assert.equal(stripHtml("<p>Привет&nbsp;&laquo;мир&raquo;</p><p>Второй<br>абзац</p><script>x()</script>"), "Привет «мир»\n\nВторой\nабзац");
});

test("canonicalUrl keeps parameters that only start like tracking ones", () => {
  assert.equal(canonicalUrl("https://a.example/news?refid=12&ref=rss&from=tg"), "https://a.example/news?refid=12");
});

test("an impossible character code does not break the text", () => {
  assert.equal(stripHtml("Цена &#9999999999; тенге &#8381;"), "Цена &#9999999999; тенге ₽");
});
