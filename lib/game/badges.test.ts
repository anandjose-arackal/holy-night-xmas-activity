import assert from "node:assert/strict";
import { test } from "node:test";
import { BADGES, badgeStatus, wonBadges } from "./badges.ts";
import { emptyProgress } from "./xp.ts";

test("badge keys are unique", () => {
  assert.equal(new Set(BADGES.map((b) => b.key)).size, BADGES.length);
});

test("a new child has no badges and every count starts at 0 (village level at 1)", () => {
  assert.deepEqual(wonBadges(emptyProgress()), []);
  for (const s of badgeStatus(emptyProgress())) assert.equal(s.n, s.badge.key === "town" ? 1 : 0, s.badge.key);
});

test("badges are won at their goal and counts stop there", () => {
  const p = { ...emptyProgress(), taskDays: [16, 19, 20], readDays: [1, 2, 3, 4, 5, 6, 7, 7, 8], shareXp: 240, upgrades: ["up2:tree", "up3:tree"] as never[] };
  const won = wonBadges(p);
  for (const k of ["first", "kings", "reader", "share", "upgrade"]) assert.ok(won.includes(k), k);
  assert.ok(!won.includes("scholar"));
  assert.equal(badgeStatus(p).find((s) => s.badge.key === "share")!.n, 10); // 12 shares, capped
  assert.equal(badgeStatus(p).find((s) => s.badge.key === "reader")!.n, 7); // day 7 twice counts once; capped
});
