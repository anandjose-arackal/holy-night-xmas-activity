import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { HUNTS, huntById, huntFor, type Hunt } from "@/content/hunt";
import { answer, canPlay, freshPlay, huntStep, openCount, reveal, type HuntView, type Play } from "@/lib/hunt";
import { type Campaign, DEFAULT_CAMPAIGN, TRIAL_DAYS, todayDay } from "@/lib/game/unlock";

// Bible Treasure Hunt. The questions' answers and hidden clues stay on this server (content/hunt.ts):
// a screen gets only the clues it opened, and the answer once it has answered. The rules are lib/hunt.ts.
// POST { action: "state" | "reveal" | "answer", child, hunt?, q?, pick? } with the player's sign-in token.

type Key = { child: string; campaign: number; hunt: string };
type Store = {
  plays(k: Key): Promise<Map<number, Play>>;
  /** Write `after` only if the stored play is still `before` (two taps, two phones): false when it was not. */
  write(k: Key, q: number, before: Play | undefined, after: Play): Promise<boolean>;
  pay(k: Key, day: number, q: number, xp: number): Promise<void>;
  /** Development only: forget this child's plays and hunt XP, to test again. */
  reset(k: Key): Promise<void>;
};

// Demo mode (no Supabase keys): plays live in this server process only, like demo progress in the browser.
const g = globalThis as { __huntDemo?: Map<string, Play> };
const demo = (g.__huntDemo ??= new Map());
const demoStore: Store = {
  async plays(k) {
    const out = new Map<number, Play>();
    for (const [id, p] of demo) {
      const [c, h, q] = id.split("|");
      if (c === k.child && h === k.hunt) out.set(+q, p);
    }
    return out;
  },
  async write(k, q, before, after) {
    const id = `${k.child}|${k.hunt}|${q}`;
    if (JSON.stringify(demo.get(id)) !== JSON.stringify(before)) return false;
    demo.set(id, after);
    return true;
  },
  async pay() {}, // the browser adds demo XP to its own progress (lib/data.ts)
  async reset(k) {
    for (const id of [...demo.keys()]) if (id.startsWith(`${k.child}|${k.hunt}|`)) demo.delete(id);
  },
};

function dbStore(db: SupabaseClient): Store {
  const where = (k: Key) => db.from("hunt_play").select("q, revealed, picked, xp").eq("child_id", k.child).eq("campaign_id", k.campaign).eq("hunt", k.hunt);
  return {
    async plays(k) {
      const { data, error } = await where(k);
      if (error) throw error;
      return new Map((data ?? []).map((r) => [r.q, { revealed: r.revealed, picked: r.picked, xp: r.xp }]));
    },
    async write(k, q, before, after) {
      const row = { child_id: k.child, campaign_id: k.campaign, hunt: k.hunt, q, ...after, updated_at: new Date().toISOString() };
      const { data, error } = before
        ? await db.from("hunt_play").update(row).eq("child_id", k.child).eq("campaign_id", k.campaign).eq("hunt", k.hunt).eq("q", q)
            .eq("revealed", before.revealed).is("picked", null).select("q")
        : await db.from("hunt_play").upsert(row, { onConflict: "child_id,campaign_id,hunt,q", ignoreDuplicates: true }).select("q");
      if (error) throw error;
      return (data ?? []).length > 0;
    },
    async pay(k, day, q, xp) {
      const { error } = await db.from("day_steps").upsert(
        { child_id: k.child, campaign_id: k.campaign, day, step: huntStep(k.hunt, q), xp },
        { onConflict: "child_id,campaign_id,day,step", ignoreDuplicates: true },
      );
      if (error) throw error;
    },
    async reset(k) {
      const [a, b] = await Promise.all([
        db.from("hunt_play").delete().eq("child_id", k.child).eq("campaign_id", k.campaign).eq("hunt", k.hunt),
        db.from("day_steps").delete().eq("child_id", k.child).eq("campaign_id", k.campaign).like("step", `hunt:${k.hunt}:%`),
      ]);
      if (a.error || b.error) throw a.error ?? b.error;
    },
  };
}

function view(h: Hunt, plays: Map<number, Play>, opened: number): HuntView {
  return {
    id: h.id,
    day: h.day,
    title: h.title,
    total: h.questions.length,
    questions: h.questions.slice(0, opened).map((x, q) => {
      const p = plays.get(q) ?? freshPlay();
      const done = p.picked != null;
      return {
        q,
        text: x.text,
        options: x.options,
        clues: x.clues.slice(0, p.revealed),
        revealed: p.revealed,
        picked: p.picked,
        xp: p.xp,
        ...(done && { correct: x.answer, ref: x.ref, explain: x.explain }),
      };
    }),
  };
}

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { action?: string; child?: unknown; hunt?: unknown; q?: unknown; pick?: unknown; testDay?: unknown; testToday?: unknown } | null;
  if (!body || typeof body.child !== "string" || !body.child) return bad("bad request");
  const child = body.child;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let store = demoStore;
  let campaign: Campaign & { id: number } = { ...DEFAULT_CAMPAIGN, id: 0 };
  if (url) {
    if (!serviceKey) return bad("not configured", 503);
    const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
    if (!token) return bad("sign in", 401);
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { data: who } = await db.auth.getUser(token);
    if (!who.user) return bad("sign in", 401);
    const [{ data: mine }, { data: c }] = await Promise.all([
      db.from("children").select("id").eq("id", child).eq("guardian_id", who.user.id).maybeSingle(),
      db.from("advent_campaigns").select("id, start_date, christmas_date, tz").eq("active", true).single(),
    ]);
    if (!mine) return bad("not your child", 403);
    if (!c) return bad("no campaign", 503);
    campaign = { id: c.id, start: c.start_date, christmas: c.christmas_date, tz: c.tz };
    store = dbStore(db);
  }

  // Development only: testDay n plays the hunt as on its nth day; "reset" forgets this child's plays and hunt XP.
  const testDay = process.env.NODE_ENV !== "production" && typeof body.testDay === "number" && body.testDay >= 1 ? body.testDay : null;
  const testToday = process.env.NODE_ENV !== "production" && typeof body.testToday === "number" ? body.testToday : null;
  const today = testToday ?? (testDay ? (huntById(String(body.hunt)) ?? HUNTS[0]).day + testDay - 1 : todayDay(campaign));
  const h = typeof body.hunt === "string" ? huntById(body.hunt) : huntFor(today);
  if (!h || h.day > today || today > h.close) return Response.json({ hunt: null, upcoming: HUNTS.some((x) => x.day > today) });
  const k: Key = { child, campaign: campaign.id, hunt: h.id };
  const opened = openCount(h.day, today, h.questions.length);

  try {
    if (testDay && body.action === "reset") await store.reset(k); // the child was checked as the caller's own above
    let plays = await store.plays(k);
    if (body.action === "reveal" || body.action === "answer") {
      const q = body.q;
      if (typeof q !== "number" || !Number.isInteger(q) || q < 0 || q >= opened) return bad("bad question");
      if (!canPlay(h.questions.map((_, i) => plays.get(i)), q)) return bad("answer the earlier questions first", 409);
      const before = plays.get(q);
      const now = before ?? freshPlay();
      const after = body.action === "reveal" ? reveal(now) : answer(now, Number(body.pick), h.questions[q].answer);
      // null: nothing to change (all clues open, or answered already): the stored play is the answer.
      if (after) await store.write(k, q, before, after);
      plays = await store.plays(k);
      // Pay on every answer call, not only the first: a payment lost to a dropped connection is made on the retry.
      // Booked on the question's own day (never a trial day, whose XP resets): one fixed day per question,
      // so the day_steps key makes it pay once, and the admin points table shows it on that day.
      const xp = body.action === "answer" ? plays.get(q)?.xp : 0;
      if (xp) await store.pay(k, Math.max(h.day + q, TRIAL_DAYS + 1), q, xp);
    }
    return Response.json({ hunt: view(h, plays, opened) });
  } catch (e) {
    console.error("hunt:", e); // e.g. PGRST205: hunt_play missing until SQL 029 runs
    return bad("try again", 500);
  }
}
