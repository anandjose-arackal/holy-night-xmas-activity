// Lists the narration lines that have no voice file yet, as JSON {file: text}, for recording in ElevenLabs.
// Usage: npm run narration -- 2 3   (days; all days when none given)
import { existsSync } from "node:fs";
import days from "../src/days.json" with { type: "json" };
import { narration, SHARED } from "../src/fit.ts";

const pick = process.argv.slice(2).map(Number);
const has = (f: string) => existsSync(new URL(`../voice/${f}`, import.meta.url));
const todo: Record<string, string> = {};
for (const [part, text] of Object.entries(SHARED)) if (!has(`${part}.mp3`)) todo[`${part}.mp3`] = text;
for (const d of days.filter((d) => !pick.length || pick.includes(d.day)))
  for (const [part, text] of Object.entries(narration(d))) {
    const f = `day-${String(d.day).padStart(2, "0")}-${part}.mp3`;
    if (!has(f)) todo[f] = text;
  }
console.log(JSON.stringify(todo, null, 1));
