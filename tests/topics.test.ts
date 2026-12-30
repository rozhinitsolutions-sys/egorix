import assert from "node:assert/strict";
import { test } from "node:test";
import { readingMinutes, relatedTo, topicsOf } from "../src/lib/news/topics";
import type { Article } from "../src/lib/news/types";

const of = (title: string, ...tags: string[]) => topicsOf({ title, tags });

test("an article gets its topics from the title and the tags, in three languages", () => {
  assert.deepEqual(of("OpenAI показала новую модель", "искусственный интеллект"), ["ai"]);
  assert.deepEqual(of("Конгресс ограничит экспорт чипов для ИИ"), ["ai", "chips"]);
  assert.deepEqual(of("Starship вышел на орбиту", "spacex"), ["space"]);
  assert.deepEqual(of("Токаев подписал указ", "кибербезопасность"), ["security"]);
  assert.deepEqual(of("Нацбанк сохранил базовую ставку"), ["money"]);
  assert.deepEqual(of("Ғалымдар жаңа вакцина жасады"), ["science"]);
  assert.deepEqual(of("Bank cuts rates"), ["money"]);
});

test("words that only look alike give no topic", () => {
  for (const title of ["Россия и Украина провели переговоры", "Марсель обыграл Лион", "В марте потеплеет", "Чиновника уволили", "Генеральный прокурор выступил", "The general said again", "Арсенал победил 3:2", "Space of time".slice(6)]) {
    assert.deepEqual(of(title), [], title);
  }
});

test("related stories share tags or topics; the rest are left out", () => {
  const a = (id: string, title: string, tags: string[], category = "world") => ({ id, title, tags, category }) as unknown as Article;
  const main = a("1", "SpaceX запустила Starship", ["spacex"], "tech");
  const list = [main, a("2", "Футбол", ["спорт"]), a("3", "Телескоп NASA", ["космос"]), a("4", "Суд против SpaceX", ["spacex"]), a("5", "Новый браузер", [], "tech")];
  assert.deepEqual(relatedTo(main, list, 4).map((x) => x.id), ["4", "3", "5"]);
});

test("reading time is never zero", () => {
  assert.equal(readingMinutes({ lead: "Коротко.", body: [] }), 1);
  assert.equal(readingMinutes({ lead: "", body: [Array(540).fill("слово").join(" ")] }), 3);
});
