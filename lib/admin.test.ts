import assert from "node:assert/strict";
import { test } from "node:test";
import { adminList, score } from "./admin.ts";

test("score matches the leaderboard sum", () => {
  assert.equal(score([], 0), 0);
  // 3 on-time tasks in a row: 60 + 25 streak, plus the step XP.
  const t = [1, 2, 3].map((day) => ({ day, onTime: true }));
  assert.equal(score(t, 45), 60 + 25 + 45);
  // a late task breaks the run
  assert.equal(score([{ day: 1, onTime: true }, { day: 2, onTime: false }, { day: 3, onTime: true }], 0), 60);
});

test("admin list takes emails and phone numbers", () => {
  const a = adminList(" A@b.co , 98765 43210,,");
  assert.ok(a.has("a@b.co"));
  assert.ok(a.has("919876543210@ourcml.com"));
  assert.equal(adminList(undefined).size, 0);
});
