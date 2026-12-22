// Bible reading relay (/relay): the children read the whole Bible together, a few verses each, from Genesis 1:1.
// The database keeps the reading pointer; these numbers mirror supabase/migrations/031 to 033. Change both together.
import { daysToChristmas, DEFAULT_CAMPAIGN, now, type Campaign } from "./game/unlock.ts";

export const MATTHEW = 47; // the New Testament's first book
/** How many verses a child gets: 10 in the Old Testament, 15 in the New. */
export const portionOf = (book: number) => (book < MATTHEW ? 10 : 15);
/**
 * Speech the phone must hear per letter. Fluent Malayalam reading takes about 85 ms a letter with its pauses (measured on
 * the day videos' narration); half of that lets quick and quiet readers pass, but not a child who only taps.
 */
const MS_PER_LETTER = 42;

export type RelayVerse = { book: string; chapter: number; verse: number; text: string };
/** What a child reads now. `paid`: today's XP is already earned. `done`: already read, and there is no more today. */
export type Relay = { done: boolean; paid: boolean; round: number; percent: number; verses: RelayVerse[] };

/** Open 23 to 25 Dec, Kerala time. */
export const relayState = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()): "soon" | "open" | "closed" => {
  const n = daysToChristmas(c, d);
  return n > 2 ? "soon" : n >= 0 ? "open" : "closed";
};

/** 23 Dec: each child reads one portion only. */
export const onePortionDay = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => daysToChristmas(c, d) === 2;

/** How much reading aloud (ms of voice) finishes these verses. */
export const readingMs = (v: RelayVerse[]) => v.reduce((n, x) => n + x.text.replace(/\s/g, "").length, 0) * MS_PER_LETTER;

/** "മത്തായി 1:16 – 2:5", or "മത്തായി 1:1 – 15" within one chapter; names both books when it crosses into the next. */
export function relayRange(v: RelayVerse[]): string {
  const a = v[0], z = v[v.length - 1];
  const end = a.book !== z.book ? `${z.book} ${z.chapter}:${z.verse}` : a.chapter !== z.chapter ? `${z.chapter}:${z.verse}` : z.verse;
  return `${a.book} ${a.chapter}:${a.verse} – ${end}`;
}
