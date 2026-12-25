import assert from "node:assert/strict";
import { test } from "node:test";
import { salary, YEARS } from "../src/lib/news/calculators";
import { GUIDES, guideBlocks } from "../src/lib/news/guides";

test("every guide has its own address, a date and sources", () => {
  assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length);
  for (const g of GUIDES) {
    assert.match(g.slug, /^[a-z0-9-]+$/);
    assert.ok(!Number.isNaN(Date.parse(g.checked)), g.slug);
    assert.ok(g.sources.length > 0 && g.sources.every((s) => s.url.startsWith("https://")), g.slug);
  }
});

test("list items are grouped", () => {
  assert.deepEqual(guideBlocks(["## А", "Текст", "1. раз", "2. два", "- пункт"]), [
    { kind: "heading", text: "А" },
    { kind: "text", text: "Текст" },
    { kind: "ordered", items: ["раз", "два"] },
    { kind: "bullets", items: ["пункт"] },
  ]);
});

test("the sums in the salary guides agree with the calculator", () => {
  const text = (slug: string) => { const g = GUIDES.find((x) => x.slug === slug)!; return [g.lead, ...g.body].join(" "); };
  const show = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, " ");
  const [a, b] = [salary(500_000, 2026).net, salary(500_000, 2027).net];
  for (const n of [a, b, b - a, YEARS[2027].mrp, YEARS[2027].minWage, 30 * YEARS[2027].mrp]) assert.ok(text("zarplata-2027").includes(show(n)), show(n));
  for (const y of [2026, 2027] as const) assert.ok(text("vychet-30-mrp").includes(show(3 * YEARS[y].mrp)));
});
