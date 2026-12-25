import assert from "node:assert/strict";
import { test } from "node:test";
import { cropSquare, dragCrop, fitText, splitLead, zoomCrop } from "./verseCard.ts";

const measure = (s: string, size: number) => s.length * size * 0.5; // fake: each character is half the font size wide

test("short verse stays at the largest size on few lines", () => {
  const f = fitText("Do not be afraid", 1000, 600, measure);
  assert.equal(f.size, 84);
  assert.deepEqual(f.lines, ["Do not be afraid"]);
});

test("long verse shrinks until it fits, and every line fits the width", () => {
  const text = "ആദിയിൽ വചനം ഉണ്ടായിരുന്നു വചനം ദൈവത്തോടുകൂടെ ഉണ്ടായിരുന്നു വചനം ദൈവമായിരുന്നു ".repeat(4);
  const f = fitText(text, 800, 800, measure);
  assert.ok(f.size < 84);
  assert.ok(f.lines.length * f.size * f.lh <= 800);
  for (const l of f.lines) assert.ok(measure(l, f.size) <= 800 || !l.includes(" "));
  assert.equal(f.lines.join(" "), text.trim().split(/\s+/).join(" ")); // no word lost
});

test("a single word wider than the box shrinks the text too", () => {
  const f = fitText("ദൈവത്തോടുകൂടെയായിരുന്നു", 400, 2000, measure); // 24 chars: fits at size <= 33
  assert.ok(measure(f.lines[0], f.size) <= 400 || f.size === 36);
  assert.ok(f.size < 84);
});

test("stops at the minimum size even when it cannot fit", () => {
  const f = fitText("word ".repeat(500), 300, 100, measure);
  assert.equal(f.size, 36);
});

test("splitLead takes a short first sentence as the lead", () => {
  assert.deepEqual(splitLead("ശ്രദ്ധാപൂര്‍വം ഉണര്‍ന്നിരിക്കുവിന്‍. സമയം എപ്പോഴാണെന്നു നിങ്ങള്‍ക്കറിവില്ലല്ലോ. വീടുവിട്ടു"), [
    "ശ്രദ്ധാപൂര്‍വം ഉണര്‍ന്നിരിക്കുവിന്‍.",
    "സമയം എപ്പോഴാണെന്നു നിങ്ങള്‍ക്കറിവില്ലല്ലോ. വീടുവിട്ടു",
  ]);
  assert.deepEqual(splitLead("Go. Now."), ["", "Go. Now."]); // too little left for the body
  assert.deepEqual(splitLead("One sentence with no break at all"), ["", "One sentence with no break at all"]);
  assert.deepEqual(splitLead("Jesus said: Keep watch and be ready, because you do not know when I will come back home. Be ready."), [
    "",
    "Jesus said: Keep watch and be ready, because you do not know when I will come back home. Be ready.",
  ]); // first sentence longer than 12 words
});

test("certificate photo: the crop stays inside the picture however far it is dragged", () => {
  for (const [w, h] of [[900, 1600], [1600, 900], [500, 500]])
    for (const zoom of [1, 2.5, 4])
      for (const d of [-9, -0.1, 0, 0.1, 9]) {
        const { sx, sy, side } = cropSquare(w, h, dragCrop(w, h, { zoom, fx: 0.5, fy: 0.5 }, d, d));
        assert.ok(sx >= 0 && sy >= 0 && sx + side <= w + 1e-6 && sy + side <= h + 1e-6);
      }
  const mid = (z: { sy: number; side: number }) => z.sy + z.side / 2;
  const from = { zoom: 1, fx: 0.5, fy: 0.3 };
  assert.ok(Math.abs(mid(cropSquare(900, 1600, from)) - mid(cropSquare(900, 1600, zoomCrop(900, 1600, from, 2)))) < 1e-6); // zoom keeps the middle
  assert.ok(dragCrop(900, 1600, { zoom: 1, fx: 0.5, fy: 0.5 }, 0, 0.1).fy < 0.5); // dragging down shows more of the top
});
