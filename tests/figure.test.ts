import assert from "node:assert/strict";
import { test } from "node:test";
import { figureOf } from "../src/lib/news/figure";
import { isTech } from "../src/lib/news/topics";

test("the number of a headline is found with its unit", () => {
  const of = (t: string) => { const f = figureOf(t); return f && `${f.value}|${f.unit}`; };
  assert.equal(of("ЕНПФ: пенсионные активы достигли 29,3 триллиона тенге"), "29,3|триллиона тенге");
  assert.equal(of("Минимальная зарплата с 1 января 2027 года вырастет до 110 тысяч тенге"), "110|тысяч тенге");
  assert.equal(of("Морозы до −35 градусов"), "−35|градусов");
  assert.equal(of("Суд обязал вернуть 36,7 га земли"), "36,7|га");
  assert.equal(of("С 30 декабря нельзя будет ввозить авто ниже Евро-5"), "30|декабря");
});

test("years, names and scores are not taken for one", () => {
  for (const t of ["Казахстан с 2027 года отменит компенсацию", "Вышел GPT-6 mini", "Авто ниже Евро-5", "Матч закончился 3:2", "Windows 12 выйдет весной"]) assert.equal(figureOf(t), null, t);
});

test("the front page takes technology, not every story about money", () => {
  const a = (title: string, category: "tech" | "kazakhstan" | "economy" = "kazakhstan") => ({ title, category, tags: [] });
  assert.ok(isTech(a("Beeline открыл спутниковую связь Starlink для владельцев iPhone")));
  assert.ok(isTech(a("Обычный заголовок", "tech")));
  assert.ok(!isTech(a("Налоги для бизнеса изменят", "economy")));
});
