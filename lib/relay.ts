// Calls of the Bible reading relay (SQL 031). Demo mode keeps its own pointer in this browser.
import { listBooks, readChapter, step } from "@/lib/bible";
import { payRelayDemo, relayPaidDemo, supabase } from "@/lib/data";
import { RELAY_VERSES, relayState, type Relay, type RelayVerse } from "@/lib/relayRules";

type Pos = { b: number; c: number; v: number }; // the next verse to give out
type Demo = { next: Pos; round: number; open: Record<string, { round: number; verses: RelayVerse[] }> };
const KEY = "relay-demo";
const START: Pos = { b: 47, c: 1, v: 1 }; // Matthew 1:1
const read = (): Demo => JSON.parse(localStorage.getItem(KEY) ?? "null") ?? { next: START, round: 1, open: {} };

/** The verses this child is reading: the ones not finished yet, else the next 15 from the shared pointer. */
export async function relayOpen(child: string): Promise<Relay> {
  if (supabase) {
    const { data, error } = await supabase.rpc("relay_open", { p_child: child });
    if (error) throw new Error(error.message);
    return data as Relay;
  }
  if (relayState() !== "open") throw new Error("closed");
  if (!read().open[child]) {
    const books = await listBooks();
    const { next, round } = read();
    const verses: RelayVerse[] = [];
    let at: Pos | null = next;
    while (at && verses.length < RELAY_VERSES) {
      const { b, c, v }: Pos = at;
      const rest = (await readChapter(b, c)).filter((x) => x.verse >= v).slice(0, RELAY_VERSES - verses.length);
      verses.push(...rest.map((x) => ({ book: books.find((k) => k.id === b)!.name, chapter: c, verse: x.verse, text: x.text })));
      const to = step(books, b, c, 1);
      at = verses.length < RELAY_VERSES ? to && { ...to, v: 1 } : { b, c, v: rest[rest.length - 1].verse + 1 };
    }
    const now = read(); // an effect that ran twice may have given them out meanwhile
    if (!now.open[child])
      localStorage.setItem(KEY, JSON.stringify({ next: at ?? START, round: at ? round : round + 1, open: { ...now.open, [child]: { round, verses } } }));
  }
  const r = read().open[child];
  return { paid: relayPaidDemo(child), round: r.round, percent: 0, verses: r.verses };
}

/** The child finished their verses. Returns the XP paid: the first finished each day pays, more pay 0. */
export async function relayDone(child: string): Promise<number> {
  if (supabase) {
    const { data, error } = await supabase.rpc("relay_done", { p_child: child });
    if (error) throw new Error(error.message);
    return data as number;
  }
  const d = read();
  delete d.open[child];
  localStorage.setItem(KEY, JSON.stringify(d));
  return payRelayDemo(child);
}
