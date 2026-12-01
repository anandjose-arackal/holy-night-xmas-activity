// Copies each day's content from the app (content/, lib/) into src/days.json, and the pictures and sounds the
// videos use into public/. Run again after editing missions, quiz or treasures: `npm run data`.
// Reuses the app's own quiz maker, so the video asks the same missing word the app does.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { PARTS } from "../src/fit.ts";
import { DAY_PRAYERS, PRAYERS } from "../../content/prayers.ts";
import { GOSPEL } from "../../content/readings.ts";
import { TREE_TOP } from "../../lib/tree.ts";
import { shownDay } from "../../lib/game/unlock.ts";
import { missions, type Lang } from "../../content/missions.ts";
import { QUIZ } from "../../content/quiz.ts";
import { makeQuiz } from "../../lib/quiz.ts";
import { PIECES, REWARDS } from "../../lib/village/layout.ts";

const app = new URL("../../public/", import.meta.url);
const pub = new URL("../public/", import.meta.url);

// Long passages: keep only the sentence holding the blank, like the app's VerseQuiz.
const END = /[.!?;:।]\s/g;
function trim(before: string, after: string) {
  const cut = [...before.matchAll(END)].pop();
  const b = cut ? "…" + before.slice(cut.index! + cut[0].length) : before;
  const e = after.search(/[.!?;।]/);
  const a = e >= 0 && e < after.length - 1 ? after.slice(0, e + 1) + " …" : after;
  return [b, a] as const;
}

// Malayalam narration (ElevenLabs): voice/day-NN-<part>.mp3, or voice/<part>.mp3 when the line is the same every day.
// A part with no file is timed from its text length and plays silent. `npm run narration` lists the lines still to record.
const voiceDir = new URL("../voice/", import.meta.url);
function voice(day: number) {
  return Object.fromEntries(
    PARTS.map((part) => {
      const file = [`day-${String(day).padStart(2, "0")}-${part}.mp3`, `${part}.mp3`].find((f) => existsSync(new URL(f, voiceDir)));
      if (!file) return [part, null];
      const path = decodeURIComponent(new URL(file, voiceDir).pathname).replace(/^\/(\w:)/, "$1");
      const secs = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).toString();
      return [part, { file, secs }];
    }),
  );
}

/** The day's treasure as the app's village places it (lib/village/layout.ts): model, size and spot in the tall painting. */
function village(world: keyof typeof PIECES) {
  const p = PIECES[world];
  if (!p.glb) return null; // no model yet: the app draws a stand-in, the video skips it
  return { glb: p.glb.replace(/^\//, "").replace(/\?.*$/, ""), part: p.part ?? null, height: world === "tree" ? TREE_TOP : p.height, spot: p.spot.tall, size: world === "tree" ? 1.3 : 1 }; // the tree as components/world/Tree.tsx sizes it
}

/** The day's prayer from the app (content/prayers.ts): its opening sentence, how many times, about how many minutes. */
function pray(day: number, l: Lang) {
  const [{ key, count }] = DAY_PRAYERS[day]!;
  const p = PRAYERS[key];
  const first = p.text[l][0];
  const line = p.text[l].length === 1 && first.length <= 70 ? first : (first.match(/^[^.!?]*[.!?]/)?.[0] ?? first);
  return { line, count, minutes: Math.max(1, Math.round((p.seconds * count) / 60)) };
}

const days = REWARDS.map(({ day, world }) => {
  const mission = missions.find((m) => m.day === day);
  if (!mission) throw new Error(`no mission for day ${day}`);
  const piece = PIECES[world];
  const lang = (l: Lang) => {
    const m = mission[l];
    const q = QUIZ[day] && (l === "ml" ? QUIZ[day]!.ml : QUIZ[day]!);
    const quiz = q
      ? makeQuiz(q.text, Object.entries(QUIZ).filter(([d]) => +d !== day).map(([, o]) => (l === "ml" ? o!.ml : o!).blank), day, q.blank)
      : makeQuiz(m.verse, missions.filter((o) => o.day !== day).map((o) => o[l].verse), day);
    if (!quiz) throw new Error(`no quiz for day ${day} ${l}`);
    const [before, after] = trim(quiz.before, quiz.after);
    return {
      title: m.title,
      ref: m.ref,
      verse: m.verse,
      reflection: m.reflection,
      task: m.task,
      prayer: m.prayer,
      story: m.story,
      quiz: { ref: q?.ref ?? m.ref, before, answer: quiz.answer, after, options: quiz.options },
      treasure: { name: piece.name[l], desc: piece.desc[l] },
      pray: pray(day, l),
    };
  };
  // flockSheep/flockLamb share the sheep and lamb pictures in the app.
  const image = world === "flockSheep" ? "sheep" : world === "flockLamb" ? "lamb" : world;
  return { day, image, label: String(shownDay(day)), gospel: GOSPEL[day] ?? null, village: village(world), voice: voice(day), en: lang("en"), ml: lang("ml") };
});

writeFileSync(new URL("../src/days.json", import.meta.url), JSON.stringify(days, null, 1));
mkdirSync(pub, { recursive: true });
if (existsSync(voiceDir)) cpSync(voiceDir, new URL("voice", pub), { recursive: true });
for (const dir of ["treasures", "bg", "brand", "sounds", "models"]) cpSync(new URL(dir, app), new URL(dir, pub), { recursive: true });
console.log(`wrote ${days.length} days`);
