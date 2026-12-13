import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { HUNTS, huntFor } from "../content/hunt.ts";
import { answer, availableXp, canPlay, freshPlay, openCount, reveal } from "./hunt.ts";
import { parseRef } from "./bibleStep.ts";

test("XP falls 20 a clue, from 100 to 20", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(availableXp), [100, 80, 60, 40, 20]);
});

test("clues open one at a time, never past five", () => {
  let p = freshPlay();
  for (let n = 2; n <= 5; n++) {
    p = reveal(p)!;
    assert.equal(p.revealed, n);
  }
  assert.equal(reveal(p), null);
});

test("a right answer pays for the clues open; a wrong one pays 0", () => {
  const three = reveal(reveal(freshPlay())!)!;
  assert.equal(answer(three, 2, 2)!.xp, 60);
  assert.equal(answer(three, 1, 2)!.xp, 0);
  assert.equal(answer(freshPlay(), 0, 0)!.xp, 100);
});

test("answering twice changes nothing, and no clue opens after answering", () => {
  const done = answer(freshPlay(), 1, 1)!;
  assert.equal(answer(done, 1, 1), null);
  assert.equal(answer(done, 0, 1), null);
  assert.equal(reveal(done), null);
});

test("bad picks are refused", () => {
  for (const pick of [-1, 4, 1.5, NaN]) assert.equal(answer(freshPlay(), pick, 0), null);
});

test("questions are played in order", () => {
  const done = answer(freshPlay(), 0, 0)!;
  assert.ok(canPlay([], 0));
  assert.ok(!canPlay([undefined], 1));
  assert.ok(!canPlay([freshPlay()], 1));
  assert.ok(canPlay([done], 1));
});

test("one question opens a day, none before the start, never more than all", () => {
  assert.deepEqual([15, 16, 17, 22, 30].map((d) => openCount(16, d, 7)), [0, 1, 2, 7, 7]);
});

test("every question has 4 options, 5 clues, an answer and a reference the reader opens", () => {
  assert.equal(new Set(HUNTS.map((h) => h.id)).size, HUNTS.length);
  for (const h of HUNTS) {
    assert.ok(h.questions.length > 0);
    assert.ok(h.close >= h.day + h.questions.length - 1, `${h.id}: closes before its last question opens`);
    for (const q of h.questions) {
      assert.equal(q.options.length, 4);
      assert.equal(q.clues.length, 5);
      assert.ok(q.answer >= 0 && q.answer < 4);
      assert.ok(parseRef(q.ref), q.ref);
      for (const t of [q.text, q.explain, ...q.options, ...q.clues]) assert.ok(t.ml && t.en);
    }
  }
  assert.equal(huntFor(HUNTS[0].day)?.id, HUNTS[0].id);
  assert.equal(huntFor(HUNTS[0].close + 1), undefined);
});

test("only the server reads the answers (content/hunt.ts)", () => {
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));
  const readers = ["app", "components", "lib"]
    .flatMap(walk)
    .filter((f) => !f.endsWith(".test.ts") && /content\/hunt["']/.test(readFileSync(f, "utf8")));
  assert.deepEqual(readers.map((f) => f.replace(/\\/g, "/")), ["app/api/hunt/route.ts"]);
});
