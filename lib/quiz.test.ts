import assert from "node:assert/strict";
import { test } from "node:test";
import { missions } from "../content/missions.ts";
import { makeQuiz, makeScramble } from "./quiz.ts";

test("hides the longest word and keeps the rest of the verse", () => {
  const q = makeQuiz("Mary gave birth to her firstborn son.", ["The shepherds hurried to Bethlehem", "angels sang glory"], 1)!;
  assert.equal(q.answer, "firstborn");
  assert.equal(q.before + q.answer + q.after, "Mary gave birth to her firstborn son.");
  assert.equal(q.options.length, 4);
  assert.ok(q.options.includes("firstborn"));
  assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4);
});

test("same seed, same quiz; a chosen word wins", () => {
  const others = ["one two three four five six seven", "eight nine ten eleven twelve"];
  assert.deepEqual(makeQuiz("Keep watch and be ready", others, 3), makeQuiz("Keep watch and be ready", others, 3));
  assert.equal(makeQuiz("Keep watch and be ready", others, 3, "watch")!.answer, "watch");
});

test("every day has a quiz with 4 distinct choices in both languages", () => {
  for (const lang of ["en", "ml"] as const) {
    for (const m of missions) {
      const others = missions.filter((o) => o.day !== m.day).map((o) => o[lang].verse);
      const q = makeQuiz(m[lang].verse, others, m.day);
      assert.ok(q, `day ${m.day} ${lang}`);
      assert.equal(q.before + q.answer + q.after, m[lang].verse);
      assert.equal(new Set(q.options).size, 4, `day ${m.day} ${lang}: ${q.options}`);
    }
  }
});

test("each Bible quote hides its chosen word once, with 4 distinct choices", async () => {
  const { QUIZ } = await import("../content/quiz.ts");
  for (const lang of ["en", "ml"] as const) {
  const quotes = Object.entries(QUIZ).map(([d, q]) => [d, lang === "ml" ? q!.ml : q] as const);
  for (const [day, q] of quotes) {
    const whole = new RegExp(String.raw`(?<![\p{L}\p{M}‍])${q!.blank}(?![\p{L}\p{M}‍])`, "gu");
    assert.equal(q!.text.match(whole)?.length, 1, `day ${day}: "${q!.blank}" must appear once`);
    const quiz = makeQuiz(q!.text, quotes.filter(([d]) => d !== day).map(([, o]) => o!.blank), Number(day), q!.blank)!;
    assert.equal(quiz.answer, q!.blank);
    assert.equal(new Set(quiz.options.map((o) => o.toLowerCase())).size, 4, `day ${day} ${lang}: ${quiz.options}`);
  }
  }
});

test("each Gospel quiz pick is a whole word once in its verse, with 4 distinct choices", async () => {
  const { readFileSync } = await import("node:fs");
  const { GOSPEL } = await import("../content/readings.ts");
  const { parseRef } = await import("./bibleStep.ts");
  const picks = Object.values(GOSPEL).flatMap((g) => g!.quiz.map(([, w]) => w));
  for (const [day, g] of Object.entries(GOSPEL)) {
    const at = parseRef(g!.ref)!;
    const verses: { verse: number; text: string }[] = JSON.parse(readFileSync(new URL(`../public/bible/${at.b}/${at.c}.json`, import.meta.url), "utf8"));
    assert.equal(g!.quiz.length, 2, `day ${day}`);
    for (const [v, word] of g!.quiz) {
      assert.ok(at.verses.includes(v), `day ${day}: verse ${v} is outside ${g!.ref}`);
      const text = verses.find((x) => x.verse === v)!.text;
      const quiz = makeQuiz(text, picks.filter((w) => w !== word), Number(day), word)!;
      assert.equal(quiz.answer, word, `day ${day} ${g!.ref.split(":")[0]}:${v}: "${word}" not a whole word in the verse`);
      const whole = new RegExp(String.raw`(?<![\p{L}\p{M}‌‍])${word}(?![\p{L}\p{M}‌‍])`, "gu");
      assert.equal(text.match(whole)?.length, 1, `day ${day}: "${word}" must appear once in verse ${v}`);
      assert.equal(new Set(quiz.options).size, 4, `day ${day}: ${quiz.options}`);
    }
  }
});

test("scramble cuts one sentence into at most 6 tiles, shuffled", () => {
  const s = makeScramble("Do not be afraid; for see, I am bringing you good news of great joy for all the people.", 3)!;
  assert.equal(s.tiles.join(" "), "Do not be afraid;");
  assert.ok(s.order.some((x, i) => x !== i));
  const long = makeScramble("For God so loved the world that he gave his only Son, so that everyone who believes in him may not perish.", 1)!;
  assert.equal(long.tiles.length, 6);
  assert.equal(long.tiles.join(" "), "For God so loved the world that he gave his");
  assert.deepEqual([...long.order].sort(), [0, 1, 2, 3, 4, 5]);
  assert.equal(makeScramble("Rejoice!", 1), null);
  for (const m of missions) for (const l of ["en", "ml"] as const) assert.ok(makeScramble(m[l].verse, m.day), `day ${m.day} ${l}`);
});
