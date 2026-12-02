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
};

/** One child's steps for the points explainer: GET /api/admin?child=<id>. */
export type StepXp = { day: number; step: string; xp: number };

// Every row of a table: PostgREST returns at most 1000 at a time, so count first and fetch the pages together.
async function all<T>(db: SupabaseClient, table: string, cols: string, campaign?: number): Promise<T[]> {
  const query = (head: boolean) => {
    const q = db.from(table).select(cols, head ? { count: "exact", head: true } : undefined);
    return campaign != null ? q.eq("campaign_id", campaign) : q;
  };
  const { count, error } = await query(true);
  if (error) throw error;
  const pages = await Promise.all(
    Array.from({ length: Math.ceil((count ?? 0) / 1000) + 1 }, async (_, i) => {
      // a stable order (the selected columns hold each table's key) so pages do not overlap or skip rows;
      // the extra last page catches rows added meanwhile
      let q = query(false);
      for (const col of cols.split(",")) q = q.order(col.trim());
      const { data, error } = await q.range(i * 1000, i * 1000 + 999);
      if (error) throw error;
      return data as T[];
    }),
  );
  return pages.flat();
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
    const child = new URL(request.url).searchParams.get("child");
    if (child) {
      const { data: st, error: e } = await db.from("day_steps").select("day, step, xp").eq("campaign_id", c.id).eq("child_id", child).order("day");
      if (e) throw e;
      const stepXp: StepXp[] = st.map((x) => ({ day: x.day, step: x.step, xp: x.xp ?? (x.step === "story" ? 5 : 10) }));
      return Response.json({ stepXp });
    }
    const rpc = async <T>(fn: string, args?: object): Promise<T> => {
      const { data, error } = await db.rpc(fn, args);
      if (error) throw error;
      return data as T;
    };
    // Step totals and logins come from 023_admin_totals.sql: one call each instead of every step row and Auth page.
    const [children, tasks, shakhas, meghalas, dioceses, stepTotals, logins] = await Promise.all([
      all<{ id: string; nickname: string; guardian_id: string; parish_id: string | null }>(db, "children", "id, nickname, guardian_id, parish_id"),
      all<{ child_id: string; day: number; completed_at: string }>(db, "completions", "child_id, day, completed_at", c.id),
      all<{ id: string; name: string; meghala_id: string }>(db, "shakhas", "id, name, meghala_id"),
      all<{ id: string; name: string; diocese_id: string }>(db, "meghalas", "id, name, diocese_id"),
      all<{ id: string; name: string }>(db, "dioceses", "id, name"),
      rpc<{ children: [string, number, number][]; daily: Record<number, number> }>("admin_step_totals", { p_campaign: c.id }),
      rpc<Record<string, string>>("admin_accounts"),
    ]);
    const accounts = new Map(
      Object.entries(logins).map(([id, email]) => [id, email.endsWith(`@${PHONE_DOMAIN}`) ? `+${email.split("@")[0]}` : email]),
    );
    const day0 = Date.UTC(+c.start_date.slice(0, 4), +c.start_date.slice(5, 7) - 1, +c.start_date.slice(8, 10));
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: c.tz, year: "numeric", month: "2-digit", day: "2-digit" });
    // Done on the date its day opened (same rule as the leaderboard streak).
    const onTime = (day: number, at: string) => fmt.format(new Date(at)) === new Date(day0 + (day - 1) * 864e5).toISOString().slice(0, 10);

    const group = <T extends { child_id: string }>(rows: T[]) => {
      const m = new Map<string, T[]>();
      for (const r of rows) (m.get(r.child_id) ?? m.set(r.child_id, []).get(r.child_id)!).push(r);
      return m;
    };
    const tasksBy = group(tasks);
    const stepsBy = new Map(stepTotals.children.map(([id, n, xp]) => [id, { n, xp }]));
    const shakha = new Map(shakhas.map((s) => [s.id, s]));
    const meghala = new Map(meghalas.map((m) => [m.id, m]));
    const diocese = new Map(dioceses.map((d) => [d.id, d.name]));

    const rows: AdminRow[] = children.map((ch) => {
      const s = ch.parish_id ? shakha.get(ch.parish_id) : undefined;
      const m = s ? meghala.get(s.meghala_id) : undefined;
      const t = tasksBy.get(ch.id) ?? [];
      const st = stepsBy.get(ch.id) ?? { n: 0, xp: 0 };
      return {
        id: ch.id,
        child: ch.nickname,
        account: accounts.get(ch.guardian_id) ?? "",
        shakha: s?.name ?? null,
        mekhala: m?.name ?? null,
        diocese: m ? (diocese.get(m.diocese_id) ?? null) : null,
        days: t.length,
        steps: st.n,
        xp: score(t.map((x) => ({ day: x.day, onTime: onTime(x.day, x.completed_at) })), st.xp),
        doneDays: t.map((x) => x.day),
        onTimeDays: t.filter((x) => onTime(x.day, x.completed_at)).map((x) => x.day),
      };
    });
    rows.sort((a, b) => b.xp - a.xp);
    // Activity per campaign day: missions and steps done, for the insights chart.
    const daily: Record<number, { tasks: number; steps: number }> = {};
    for (const t of tasks) (daily[t.day] ??= { tasks: 0, steps: 0 }).tasks++;
    for (const [day, n] of Object.entries(stepTotals.daily)) (daily[+day] ??= { tasks: 0, steps: 0 }).steps = n;
    // Points explainer and admin page load the same list; let the browser reuse it for a minute.
    return Response.json({ rows, accounts: accounts.size, daily }, { headers: { "Cache-Control": "private, max-age=60" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
