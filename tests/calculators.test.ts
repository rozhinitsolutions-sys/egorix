import assert from "node:assert/strict";
import { test } from "node:test";
import { deposit, loan, salary, yearOf } from "../src/lib/news/calculators";

test("salary matches published examples for 2026", () => {
  assert.deepEqual(salary(500_000, 2026), { pension: 50_000, health: 10_000, tax: 31_025, net: 408_975, higherRateLater: false });
  assert.equal(salary(300_000, 2026).net, 250_575);
});

test("salary in 2027: minimum wage without income tax, the deduction on request, limits of contributions", () => {
  assert.deepEqual(salary(110_000, 2027), { pension: 11_000, health: 2_200, tax: 0, net: 96_800, higherRateLater: false });
  assert.equal(salary(500_000, 2027).tax, 29_921);
  assert.equal(salary(500_000, 2027, false).tax, 44_000);
  const high = salary(6_000_000, 2027);
  assert.deepEqual([high.pension, high.health, high.higherRateLater], [550_000, 44_000, true]);
  assert.equal(salary(0, 2027).net, 0);
});

test("loan and deposit", () => {
  assert.deepEqual(loan(1_200_000, 0, 12), { payment: 100_000, total: 1_200_000, overpaid: 0 });
  assert.equal(loan(1_000_000, 12, 12).payment, 88_849);
  assert.deepEqual(deposit(1_000_000, 12, 12), { total: 1_126_825, paidIn: 1_000_000, interest: 126_825 });
  assert.deepEqual(deposit(100, 0, 3, 10), { total: 120, paidIn: 120, interest: 0 });
});

test("the year changes with the calendar and stays at the last one known", () => {
  assert.deepEqual(["2026-12-31", "2027-01-01", "2031-05-05"].map(yearOf), [2026, 2027, 2027]);
});
