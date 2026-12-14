import assert from "node:assert/strict";
import { test } from "node:test";
import { PRAYERS } from "../content/prayers.ts";
import { ITEM_KINDS, TREE_ITEMS, amountFor, applyHelp, helpOpen, item, jigsawOrder, spots, treeVisible, type DioceseTree } from "./dioceseTree.ts";
import { ORNAMENTS } from "./tree.ts";

const empty: DioceseTree = { name: "D", items: {}, placed: [], helpers: 0 };

test("one help is 10 prayers or 1 game", () => {
  assert.equal(amountFor("dstar"), 10);
  assert.equal(amountFor("dred"), 1);
});

test("help is open 19 to 25 Dec, Kerala time", () => {
  assert.equal(helpOpen(undefined, new Date("2026-12-18T18:29:00Z")), false);
  assert.equal(helpOpen(undefined, new Date("2026-12-18T18:31:00Z")), true);
  assert.equal(helpOpen(undefined, new Date("2026-12-25T18:00:00Z")), true);
  assert.equal(helpOpen(undefined, new Date("2026-12-25T18:31:00Z")), false);
  assert.equal(treeVisible(undefined, new Date("2026-12-25T18:31:00Z")), true);
  assert.equal(treeVisible(undefined, new Date("2026-12-18T18:29:00Z")), false);
});

test("a finished goal hangs one item and keeps the rest", () => {
  let t: DioceseTree = { ...empty, items: { dstar: { progress: 95, done: 0 } } };
  const r = applyHelp(t, "dstar");
  assert.deepEqual(r.tree.items.dstar, { progress: 5, done: 1 });
  assert.deepEqual(r.tree.placed, ["dstar"]);
  assert.equal(r.placed, true);
  t = r.tree;
  assert.equal(applyHelp(t, "dstar").placed, false);
});

test("light strings count but are not hung", () => {
  const r = applyHelp({ ...empty, items: { lights: { progress: 495, done: 2 } } }, "lights");
  assert.deepEqual(r.tree.items.lights, { progress: 5, done: 3 });
  assert.deepEqual(r.tree.placed, []);
});

test("spots: never run out, never move, spread over the whole tree", () => {
  const many = spots(400);
  assert.equal(many.length, 400);
  assert.equal(new Set(many.map((p) => p.map((v) => v.toFixed(3)).join())).size, 400);
  assert.deepEqual(spots(10), many.slice(0, 10));
  // Even the first 12 reach the top and bottom halves and all four sides.
  const first = spots(12);
  assert.ok(first.some((p) => p[1] > 2.6) && first.some((p) => p[1] < 2.0));
  const sides = new Set(first.map(([x, , z]) => Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * 4) % 4));
  assert.equal(sides.size, 4);
});

test("items: prayer items name a prayer, games do not; keys do not clash with village ornaments", () => {
  for (const k of ITEM_KINDS) {
    const it = item(k);
    assert.equal(it.task === "prayer", !!it.prayer && it.prayer in PRAYERS, k);
    assert.ok(!(k in ORNAMENTS), k);
    assert.ok(it.goal > 0 && it.gapS > 0, k);
  }
  assert.equal(Object.keys(TREE_ITEMS).length, 13);
});

test("jigsaw never starts solved", () => {
  for (let s = 0; s < 50; s++) assert.notDeepEqual(jigsawOrder(s), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

test("SQL help_tree mirrors TREE_ITEMS (key, goal, amount, gap)", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(new URL("../supabase/migrations/027_diocese_tree.sql", import.meta.url), "utf8");
  const rows = [...sql.matchAll(/\('(\w+)', (\d+), (\d+), (\d+)\)/g)].map(([, k, g, a, s]) => [k, +g, +a, +s]);
  assert.deepEqual(
    rows,
    ITEM_KINDS.map((k) => [k, item(k).goal, amountFor(k), item(k).gapS]),
  );
});
