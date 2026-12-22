import assert from "node:assert/strict";
import { test } from "node:test";
import { onePortionDay, portionOf, readingMs, relayRange, relayState } from "./relayRules.ts";

test("the relay is open 23 to 25 Dec, Kerala time", () => {
  assert.equal(relayState(undefined, new Date("2026-12-22T18:29:00Z")), "soon");
  assert.equal(relayState(undefined, new Date("2026-12-22T18:31:00Z")), "open"); // 23 Dec, 00:01
  assert.equal(relayState(undefined, new Date("2026-12-25T18:29:00Z")), "open"); // 25 Dec, 23:59
  assert.equal(relayState(undefined, new Date("2026-12-25T18:31:00Z")), "closed");
});

test("one portion each on 23 Dec only", () => {
  assert.equal(onePortionDay(undefined, new Date("2026-12-22T18:31:00Z")), true); // 23 Dec, 00:01
  assert.equal(onePortionDay(undefined, new Date("2026-12-23T18:29:00Z")), true);
  assert.equal(onePortionDay(undefined, new Date("2026-12-23T18:31:00Z")), false);
});

test("10 verses in the Old Testament, 15 in the New", () => {
  assert.deepEqual([1, 46, 47, 73].map(portionOf), [10, 10, 15, 15]);
});

test("longer verses need more reading aloud; spaces do not count", () => {
  const v = (text: string) => ({ book: "Mt", chapter: 1, verse: 1, text });
  assert.equal(readingMs([v("ab c"), v("d")]), 4 * 42);
});

test("the range names a chapter or book again only when it changes", () => {
  const v = (book: string, chapter: number, verse: number) => ({ book, chapter, verse, text: "" });
  assert.equal(relayRange([v("Mt", 1, 1), v("Mt", 1, 15)]), "Mt 1:1 – 15");
  assert.equal(relayRange([v("Mt", 1, 16), v("Mt", 2, 5)]), "Mt 1:16 – 2:5");
  assert.equal(relayRange([v("Mt", 28, 20), v("Mk", 1, 14)]), "Mt 28:20 – Mk 1:14");
});
