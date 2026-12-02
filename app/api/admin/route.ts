import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { adminList, score } from "@/lib/admin";
import { PHONE_DOMAIN } from "@/lib/loginId";

export type AdminRow = {
  id: string;
  child: string;
  account: string; // email, or phone number for a phone account
  shakha: string | null;
  mekhala: string | null;
  diocese: string | null;
  days: number; // tasks (missions) completed
  steps: number; // read, Mass, story, prayer and share steps done
  xp: number;
  doneDays: number[]; // campaign days whose mission is completed
  onTimeDays: number[]; // missions done on their own date (these make the streak)
  stepXp: { day: number; step: string; xp: number }[]; // each step's XP, for the points explainer
};

// Every row of a table: PostgREST returns at most 1000 at a time.
async function all<T>(db: SupabaseClient, table: string, cols: string, campaign?: number): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from(table).select(cols).range(from, from + 999);
    if (campaign != null) q = q.eq("campaign_id", campaign);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data as T[]));
    if (data.length < 1000) return out;
  }
}

// Members and their play details for the admin panel. Only accounts listed in ADMIN_EMAILS get an answer.
// The service role key stays here on the server.
export async function GET(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!url || !serviceKey) return Response.json({ error: "not configured" }, { status: 503 });
  if (!token) return Response.json({ error: "sign in" }, { status: 401 });

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data } = await db.auth.getUser(token);
  if (!data.user) return Response.json({ error: "sign in" }, { status: 401 });
  if (!adminList(process.env.ADMIN_EMAILS).has(data.user.email?.toLowerCase() ?? "")) {
    return Response.json({ error: "not an admin" }, { status: 403 });
  }

  try {
    const { data: c, error } = await db.from("advent_campaigns").select("id, start_date, tz").eq("active", true).single();
    if (error) throw error;
    const [children, tasks, steps, shakhas, meghalas, dioceses] = await Promise.all([
      all<{ id: string; nickname: string; guardian_id: string; parish_id: string | null }>(db, "children", "id, nickname, guardian_id, parish_id"),
      all<{ child_id: string; day: number; completed_at: string }>(db, "completions", "child_id, day, completed_at", c.id),
      all<{ child_id: string; day: number; step: string; xp: number | null }>(db, "day_steps", "child_id, day, step, xp", c.id),
      all<{ id: string; name: string; meghala_id: string }>(db, "shakhas", "id, name, meghala_id"),
      all<{ id: string; name: string; diocese_id: string }>(db, "meghalas", "id, name, diocese_id"),
      all<{ id: string; name: string }>(db, "dioceses", "id, name"),
    ]);
    const accounts = new Map<string, string>();
    for (let page = 1; ; page++) {
      const { data: u, error: e } = await db.auth.admin.listUsers({ page, perPage: 1000 });
      if (e) throw e;
      for (const x of u.users) {
        const email = x.email ?? "";
        accounts.set(x.id, email.endsWith(`@${PHONE_DOMAIN}`) ? `+${email.split("@")[0]}` : email);
      }
      if (u.users.length < 1000) break;
    }

    const day0 = Date.UTC(+c.start_date.slice(0, 4), +c.start_date.slice(5, 7) - 1, +c.start_date.slice(8, 10));
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: c.tz, year: "numeric", month: "2-digit", day: "2-digit" });
    // Done on the date its day opened (same rule as the leaderboard streak).
    const onTime = (day: number, at: string) => fmt.format(new Date(at)) === new Date(day0 + (day - 1) * 864e5).toISOString().slice(0, 10);

    const group = <T extends { child_id: string }>(rows: T[]) => {
      const m = new Map<string, T[]>();
      for (const r of rows) m.set(r.child_id, [...(m.get(r.child_id) ?? []), r]);
      return m;
    };
    const tasksBy = group(tasks);
    const stepsBy = group(steps);
    const shakha = new Map(shakhas.map((s) => [s.id, s]));
    const meghala = new Map(meghalas.map((m) => [m.id, m]));
    const diocese = new Map(dioceses.map((d) => [d.id, d.name]));

    const rows: AdminRow[] = children.map((ch) => {
      const s = ch.parish_id ? shakha.get(ch.parish_id) : undefined;
      const m = s ? meghala.get(s.meghala_id) : undefined;
      const t = tasksBy.get(ch.id) ?? [];
      const st = stepsBy.get(ch.id) ?? [];
      return {
        id: ch.id,
        child: ch.nickname,
        account: accounts.get(ch.guardian_id) ?? "",
        shakha: s?.name ?? null,
        mekhala: m?.name ?? null,
        diocese: m ? (diocese.get(m.diocese_id) ?? null) : null,
        days: t.length,
        steps: st.length,
        xp: score(t.map((x) => ({ day: x.day, onTime: onTime(x.day, x.completed_at) })), st),
        doneDays: t.map((x) => x.day),
        onTimeDays: t.filter((x) => onTime(x.day, x.completed_at)).map((x) => x.day),
        stepXp: st.map((x) => ({ day: x.day, step: x.step, xp: x.xp ?? (x.step === "story" ? 5 : 10) })),
      };
    });
    rows.sort((a, b) => b.xp - a.xp);
    // Activity per campaign day: missions and steps done, for the insights chart.
    const daily: Record<number, { tasks: number; steps: number }> = {};
    for (const t of tasks) (daily[t.day] ??= { tasks: 0, steps: 0 }).tasks++;
    for (const s of steps) (daily[s.day] ??= { tasks: 0, steps: 0 }).steps++;
    return Response.json({ rows, accounts: accounts.size, daily });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
