import assert from "node:assert/strict";
import { test } from "node:test";
import { ORNAMENTS } from "./tree.ts";
import { SHOP_KINDS, demoEarn, freeToHang, jigsawOrder, shopOpen, tally } from "./treeShop.ts";

test("tally counts by kind and today only", () => {
  const rows = [
    { kind: "pinkball", on: "2026-12-18" },
    { kind: "pinkball", on: "2026-12-19" },
    { kind: "nope", on: "2026-12-19" },
  ];
  assert.deepEqual(tally(rows, "2026-12-19"), { counts: { pinkball: 2 }, today: 1 });
});

test("freeToHang subtracts hung items", () => {
  const hung = [{ k: "pinkball" }, { k: "red" }, { k: "tealball" }, { k: "tealball" }];
  assert.deepEqual(freeToHang({ pinkball: 2, tealball: 1 }, hung), { pinkball: 1, tealball: 0 });
});

test("shopOpen from 18 Dec Kerala time", () => {
  assert.equal(shopOpen(undefined, new Date("2026-12-17T18:29:00Z")), false);
  assert.equal(shopOpen(undefined, new Date("2026-12-17T18:31:00Z")), true);
});

test("jigsawOrder is a shuffled 0..8", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const o = jigsawOrder(seed);
    assert.deepEqual([...o].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    assert.ok(o.some((v, i) => v !== i), `seed ${seed} is the identity`);
  }
});

test("shop keys never clash with reading ornaments", () => {
  for (const k of SHOP_KINDS) assert.ok(!(k in ORNAMENTS), k);
});

test("demoEarn enforces date and limit", () => {
  const on = (d: string, n: number) => Array.from({ length: n }, () => ({ kind: "silverball", on: d }));
  assert.throws(() => demoEarn(on("2026-12-19", 5), "pinkball", "2026-12-19", true), /daily limit/);
  const rows = demoEarn([...on("2026-12-19", 4), ...on("2026-12-18", 5)], "pinkball", "2026-12-19", true);
  assert.equal(rows.length, 10);
  assert.equal(rows.filter((r) => r.on === "2026-12-19").length, 5);
  assert.throws(() => demoEarn([], "pinkball", "2026-12-19", false), /shop closed/);
});
