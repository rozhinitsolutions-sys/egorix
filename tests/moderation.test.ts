import assert from "node:assert/strict";
import { test } from "node:test";
import { checkComment } from "../src/lib/news/moderation";

test("ordinary comments are approved", () => {
  assert.equal(checkComment("Айгерим", "Хорошая новость, давно пора было построить").status, "approved");
  assert.equal(checkComment("Ерлан", "Небо над Алматы сегодня чистое").status, "approved");
});

test("links, obscenities, caps and floods are held", () => {
  assert.equal(checkComment("Bot", "Заходи на casino.xyz").status, "pending");
  assert.equal(checkComment("Bot", "смотри https://example.com").status, "pending");
  assert.equal(checkComment("Злой", "ну ты и мудак").status, "pending");
  assert.equal(checkComment("Крик", "ЭТО ВСЁ ОБМАН И НЕПРАВДА ВСЕХ НАС ДУРЯТ").status, "pending");
  assert.equal(checkComment("Флуд", "аааааааааааа").status, "pending");
});
