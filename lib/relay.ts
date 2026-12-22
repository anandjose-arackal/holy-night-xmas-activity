// Calls of the Bible reading relay (SQL 031 to 033). Demo mode keeps its own pointer in this browser.
import { listBooks, readChapter, step } from "@/lib/bible";
import { payRelayDemo, relayPaidDemo, supabase } from "@/lib/data";
import { MATTHEW, onePortionDay, portionOf, relayState, type Relay, type RelayVerse } from "@/lib/relayRules";

type Pos = { b: number; c: number; v: number }; // the next verse to give out
type Portion = { round: number; verses: RelayVerse[] };
type Demo = { next: Pos; round: number; open: Record<string, Portion>; last?: Record<string, Portion> };
const KEY = "relay-demo";
const START: Pos = { b: 1, c: 1, v: 1 }; // Genesis 1:1
const read = (): Demo => JSON.parse(localStorage.getItem(KEY) ?? "null") ?? { next: START, round: 1, open: {} };

/** The verses this child is reading: the ones not finished yet, else the next from the shared pointer (23 Dec: only one portion). */
export async function relayOpen(child: string): Promise<Relay> {
  if (supabase) {
    const { data, error } = await supabase.rpc("relay_open", { p_child: child });
    if (error) throw new Error(error.message);
    return data as Relay;
  }
  if (relayState() !== "open") throw new Error("closed");
  const last = read().last?.[child];
  if (!read().open[child] && last && onePortionDay()) return { done: true, paid: true, percent: 0, ...last };
  if (!read().open[child]) {
    const books = await listBooks();
    const { next, round } = read();
    const verses: RelayVerse[] = [];
    const size = portionOf(next.b);
    let at: Pos | null = next;
    while (at && verses.length < size && !(at.b >= MATTHEW && next.b < MATTHEW)) {
      const { b, c, v }: Pos = at;
      const rest = (await readChapter(b, c)).filter((x) => x.verse >= v).slice(0, size - verses.length);
      verses.push(...rest.map((x) => ({ book: books.find((k) => k.id === b)!.name, chapter: c, verse: x.verse, text: x.text })));
      const to = step(books, b, c, 1);
      at = verses.length < size ? to && { ...to, v: 1 } : { b, c, v: rest[rest.length - 1].verse + 1 };
    }
    const now = read(); // an effect that ran twice may have given them out meanwhile
    if (!now.open[child])
      localStorage.setItem(KEY, JSON.stringify({ ...now, next: at ?? START, round: at ? round : round + 1, open: { ...now.open, [child]: { round, verses } } }));
  }
  const r = read().open[child];
  return { done: false, paid: relayPaidDemo(child), round: r.round, percent: 0, verses: r.verses };
}

/** The child finished their verses. Returns the XP paid: the first finished each day pays, more pay 0. */
export async function relayDone(child: string): Promise<number> {
  if (supabase) {
    const { data, error } = await supabase.rpc("relay_done", { p_child: child });
    if (error) throw new Error(error.message);
    return data as number;
  }
  const d = read();
  d.last = { ...d.last, [child]: d.open[child] };
  delete d.open[child];
  localStorage.setItem(KEY, JSON.stringify(d));
  return payRelayDemo(child);
}
