import { loadFont as loadAnek } from "@remotion/google-fonts/AnekMalayalam";
import { loadFont as loadMerri } from "@remotion/google-fonts/Merriweather";
import { loadFont as loadNoto } from "@remotion/google-fonts/NotoSans";
import { loadFont as loadNotoMl } from "@remotion/google-fonts/NotoSansMalayalam";
import days from "./days.json";

// Same palette and fonts as the app (app/globals.css, app/layout.tsx).
export const C = {
  night: "#24151a",
  gold: "#e9cf98",
  cream: "#f8f1e4",
  parchment: "#fcf1d8",
  parchment2: "#f3e2bd",
  rim: "#dcae55",
  crimson: "#b3222a",
  crimsonDark: "#7e1418",
  ink: "#3b2414",
  inkSoft: "#6b4a2e",
  forest: "#4d6b3c",
};

const serif = loadMerri("normal", { weights: ["700", "900"], subsets: ["latin"] }).fontFamily;
const latin = loadNoto("normal", { weights: ["400", "600", "700"], subsets: ["latin"] }).fontFamily;
const ml = loadNotoMl("normal", { weights: ["400", "600", "700"], subsets: ["malayalam"] }).fontFamily;
const mlTight = loadAnek("normal", { weights: ["600", "700", "800"], subsets: ["malayalam"] }).fontFamily;

export const FONT = {
  body: `${latin}, ${ml}, sans-serif`,
  display: `${serif}, ${mlTight}, Georgia, serif`,
};

export type Lang = "en" | "ml";
export type DayData = (typeof days)[number];
export type DayText = DayData["en"];

export const getDay = (day: number) => {
  const d = days.find((x) => x.day === day);
  if (!d) throw new Error(`No day ${day}: run npm run data`);
  return d;
};

export const LABELS = {
  en: { day: "Day", unlocked: "Treasure unlocked!", read: "Today's Scripture", question: "Question", quiz: "Fill in the missing word", right: "Well done!", task: "Today's Task", prayer: "Prayer", story: "Story", amen: "Amen", theme: "Today's theme", times: "times", minutes: "min", crib: "Add it to the crib!", gospel: "Today's Gospel", steps: ["Log in and record your progress", "Take the quiz", "Build your village"] },
  ml: { day: "ദിവസം", unlocked: "ഇന്ന് കിട്ടിയ നിധി!", read: "ഇന്നത്തെ തിരുവചനം", question: "ചോദ്യം", quiz: "വിട്ടുപോയ വാക്ക് കണ്ടെത്താം", right: "മിടുക്ക്!", task: "ഇന്നത്തെ ദൗത്യം", prayer: "പ്രാർത്ഥന", story: "കഥ", amen: "ആമേൻ", theme: "ഇന്നത്തെ വിഷയം", times: "തവണ", minutes: "മിനിറ്റ്", crib: "പുൽക്കൂട്ടിൽ ചേർക്കാം", gospel: "ഇന്നത്തെ സുവിശേഷം", steps: ["ലോഗിൻ ചെയ്ത് പുരോഗതി രേഖപ്പെടുത്താം", "ക്വിസിൽ പങ്കെടുക്കാം", "ഗ്രാമം പണിയാം"] },
} satisfies Record<Lang, Record<string, string | string[]>>;


import { CPS, FPS, narration, SHARED, type Part } from "./fit";
export { pages, fitText, FPS } from "./fit";

/** The narration file for a part of a day (Malayalam only), or null when it has not been recorded. */
export const voiceOf = (day: number, lang: Lang, part: Part) => (lang === "ml" ? (getDay(day).voice[part] as { file: string; secs: number } | null) : null);

/** How long the voice speaks in a part: the recording, or its text length at the narration pace. */
export const speechFrames = (day: number, lang: Lang, part: Part) => {
  const v = voiceOf(day, lang, part);
  const text = part === "quiz" || part === "crib" ? SHARED[part] : narration(getDay(day))[part];
  return Math.ceil((v ? v.secs : text.length / CPS) * FPS);
};
