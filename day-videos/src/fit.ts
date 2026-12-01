// Plain text and timing helpers, free of imports so scripts/ can use them too.

export const FPS = 30;
// Narration pace in characters a second, used to trim the story and to time scenes that have no voice file yet.
export const CPS = 14;
export const STORY_SECS = 17; // the story is cut at a sentence end to about this long, so a day stays near one minute

/** Splits long text into screen-sized pages at sentence ends. */
export function pages(text: string, max: number) {
  const sentences = text.match(/[^.!?।]+[.!?।]*["'’”]*\s*/g) ?? [text];
  const out: string[] = [];
  for (const s of sentences) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + s.length <= max) out[last] += s;
    else out.push(s);
  }
  return out.map((p) => p.trim()).filter(Boolean);
}

/** Text cut at a sentence end to what can be said in `secs`, ending in "…" when cut (the app has it all). */
export function fitText(text: string, secs: number) {
  const room = Math.floor(secs * CPS);
  let out = "";
  for (const s of pages(text, 0)) {
    if (out.length + s.length + 1 <= room) out += (out ? " " : "") + s;
    else {
      if (!out) out = s.slice(0, room).replace(/\s+\S*$/, ""); // even the first sentence is too long: cut at a word
      return out.replace(/[.।]?$/, "…");
    }
  }
  return out;
}

// The liturgy site shortens some book names; say them in full.
const SPOKEN_BOOKS: Record<string, string> = { "മത്താ": "മത്തായി", "യോഹ": "യോഹന്നാൻ", "മര്‍ക്കോ": "മർക്കോസ്" };

/** "മർക്കോസ് 13:33-37" said aloud: chapter, then verses. */
export function spokenRef(ref: string) {
  const m = ref.match(/^(.*?)\s*(\d+):(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!m) return ref;
  const [, short, ch, a, b] = m;
  const book = SPOKEN_BOOKS[short] ?? short;
  return `${book} ${ch}-ാം അദ്ധ്യായം ${b ? `${a} മുതൽ ${b} വരെ വാക്യങ്ങൾ` : `${a}-ാം വാക്യം`}`;
}

type Ml = {
  title: string;
  ref: string;
  reflection: string;
  task: string;
  story: { title: string; body: string };
  treasure: { name: string; desc: string };
  pray: { line: string; count: number; minutes: number };
};
type Day = { ml: Ml; gospel: { ml: string } | null };

// DRAFT — Malayalam narration wording needs the same review as the mission text.
/** What the voice says in each scene of a day. quiz and crib are the same every day, so they are shared files. */
export const narration = ({ ml: t, gospel }: Day) => ({
  intro: `ഇന്നത്തെ വിഷയം: ${t.title}. ഇന്ന് കിട്ടിയ നിധി: ${t.treasure.name}. ${t.treasure.desc}`,
  read: `ഇന്നത്തെ തിരുവചനം, ${spokenRef(t.ref)}. ${t.reflection}${gospel ? ` ഇന്നത്തെ സുവിശേഷം, ${spokenRef(gospel.ml)}.` : ""}`,
  task: `ഇന്നത്തെ ദൗത്യം. ${t.task}`,
  pray: `ഇന്നത്തെ പ്രാർത്ഥന: ${t.pray.line} ${t.pray.count === 1 ? "ഒരു" : t.pray.count} തവണ ചൊല്ലാം.`,
  story: `${t.story.title}. ${fitText(t.story.body, STORY_SECS).replace(/…$/, "").replace(/([^.!?।])$/, "$1.")}`,
});
export const SHARED = { quiz: "വിട്ടുപോയ വാക്ക് കണ്ടെത്താമോ?", crib: "നിധി പുൽക്കൂട്ടിൽ ചേർക്കാം!" } as const;
export const PARTS = ["intro", "read", "quiz", "task", "pray", "story", "crib"] as const;
export type Part = (typeof PARTS)[number];
