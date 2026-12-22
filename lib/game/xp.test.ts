import assert from "node:assert/strict";
import { test } from "node:test";
import { streakXp } from "../../content/feastQuiz.ts";
import { balance, canBuy, currentStreak, earned, emptyProgress, longestRun, xpParts } from "./xp.ts";

test("each step pays once per day", () => {
  const p = { ...emptyProgress(), readDays: [1, 1, 2], massDays: [1], taskDays: [1], storyDays: [1] };
  assert.equal(earned(p), 2 * 10 + 10 + 20 + 5);
});

test("Mass pays 30 in church, 15 at home, 10 for old ticks; prayer sets pay their stored XP", () => {
  const p = { ...emptyProgress(), massDays: [1, 2, 3], massXp: { 1: 30, 2: 15 }, prayXp: { 1: 40, 2: 20 } };
  assert.equal(earned(p), 30 + 15 + 10 + 40 + 20);
});

test("shared pictures add their XP", () => {
  assert.equal(earned({ ...emptyProgress(), shareXp: 60 }), 60);
});

test("streak milestones pay once each, from the longest on-time run", () => {
  assert.equal(longestRun([1, 2, 3, 5, 6]), 3);
  const p = { ...emptyProgress(), onTimeDays: [1, 2, 3, 4, 5, 6, 7] };
  assert.equal(earned(p), 25 + 50);
});

test("current streak ends today or yesterday; catch-up days are not on time", () => {
  assert.equal(currentStreak([3, 4, 5], 5), 3);
  assert.equal(currentStreak([3, 4, 5], 6), 3); // today not done yet
  assert.equal(currentStreak([3, 4, 5], 7), 0); // a day was missed
  assert.equal(currentStreak([], 1), 0);
});

test("buying spends XP and each item is bought once", () => {
  const p = { ...emptyProgress(), taskDays: [1, 2], readDays: [1, 2] }; // 60 XP
  assert.equal(canBuy(p, "snowman"), true);
  assert.equal(canBuy(p, "reindeer"), false);
  const after = { ...p, bonus: ["snowman" as const] };
  assert.equal(balance(after), 20);
  assert.equal(canBuy(after, "snowman"), false);
});

test("Mass gifts come with days of Mass in a row", async () => {
  const { massGifts } = await import("./xp.ts");
  assert.deepEqual(massGifts([]), []);
  assert.deepEqual(massGifts([1, 3, 5]), []); // never two in a row
  assert.deepEqual(massGifts([4, 5]), ["snowflake"]);
  assert.deepEqual(massGifts([1, 2, 3, 4, 10, 11]), ["snowflake", "candy"]);
  assert.deepEqual(massGifts(Array.from({ length: 12 }, (_, i) => i + 1)), ["snowflake", "candy", "gingerbread", "socks", "gift"]);
});

test("from 1 December trial-day XP stops counting; during the trial it counts", () => {
  const p = { ...emptyProgress(), taskDays: [1, 2, 3], readDays: [2, 3], prayXp: { 1: 40, 3: 20 }, onTimeDays: [1, 2, 3] };
  assert.equal(earned(p), 3 * 20 + 2 * 10 + 40 + 20 + 25); // trial still on (xpFrom 1): all of it, streak of 3
  assert.equal(earned({ ...p, xpFrom: 3 }), 20 + 10 + 20); // 1 December: only day 3, no streak bonus
});

test("the daily chest adds its XP from xpFrom on", async () => {
  assert.equal(earned({ ...emptyProgress(), chestXp: { 1: 10, 3: 15 }, xpFrom: 3 }), 15);
});

test("helping the diocese tree adds its XP", () => {
  const p = { ...emptyProgress(), treeXp: { 21: 50, 22: 10 } };
  assert.equal(earned(p), 60);
  assert.deepEqual(xpParts(p).tree, { count: 2, xp: 60 });
});

test("upgrades cost 50 then 100 and stop at level 3", async () => {
  const { nextUpgrade, pieceLevel, canUpgrade, spent } = await import("./xp.ts");
  assert.equal(pieceLevel([], "snowman"), 1);
  assert.deepEqual(nextUpgrade([], "snowman"), { item: "up2:snowman", level: 2, price: 50 });
  assert.deepEqual(nextUpgrade(["up2:snowman"], "snowman"), { item: "up3:snowman", level: 3, price: 100 });
  assert.equal(nextUpgrade(["up2:snowman", "up3:snowman"], "snowman"), null);
  assert.equal(spent(["snowman"], ["up2:snowman", "up3:snowman"]), 40 + 50 + 100);
  const p = { ...emptyProgress(), readDays: [1, 2, 3, 4, 5], upgrades: [] as never[] }; // 50 XP
  assert.equal(canUpgrade(p, "tree"), true);
  assert.equal(balance({ ...p, upgrades: ["up2:tree"] }), 0);
});

test("village level grows with earned XP and reports progress to the next", async () => {
  const { villageLevel } = await import("./xp.ts");
  assert.deepEqual(villageLevel(0), { level: 1, from: 0, to: 60, progress: 0 });
  assert.equal(villageLevel(59).level, 1);
  assert.equal(villageLevel(60).level, 2);
  assert.equal(villageLevel(105).progress, 0.5);
  assert.deepEqual(villageLevel(5000), { level: 10, from: 2000, to: null, progress: 1 });
});

test("the Bible relay adds its stored XP per day", () => {
  const p = { ...emptyProgress(), relayXp: { 25: 500, 26: 500 } };
  assert.equal(earned(p), 1000);
  assert.deepEqual(xpParts(p).relay, { count: 2, xp: 1000 });
});

test("xpParts splits earned XP by kind and adds up to it", async () => {
  
  const p = { ...emptyProgress(), readDays: [1, 2], massDays: [1], massXp: { 1: 15 }, taskDays: [1, 2, 3], onTimeDays: [1, 2, 3], prayXp: { 2: 28 }, shareXp: 40, chestXp: { 3: 10 } };
  const parts = xpParts(p);
  assert.deepEqual(parts.read, { count: 2, xp: 20 });
  assert.deepEqual(parts.share, { count: 2, xp: 40 });
  assert.deepEqual(parts.streak, { count: 3, xp: 25 });
  assert.equal(Object.values(parts).reduce((n, x) => n + x.xp, 0), earned(p));
});

test("feast quiz: a run of right answers pays 10, 20, 30...; a wrong one resets it", () => {
  assert.deepEqual(streakXp([true, true, true, true, true, true]), [10, 20, 30, 40, 50, 60]);
  assert.deepEqual(streakXp([true, true, false, true, true, true]), [10, 20, 0, 10, 20, 30]);
  assert.equal(earned({ ...emptyProgress(), feastXp: 210 }), 210);
});
