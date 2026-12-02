"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AdminRow } from "@/app/api/admin/route";
import { supabase } from "@/lib/data";
import { phoneEmail, readId } from "@/lib/loginId";
import { parch, redBtn } from "@/lib/ui";

const NONE = "(none)";
const PAGE = 50;
const box = "rounded-xl border-2 border-rim bg-white/80 px-3 py-2 text-ink";
const page = "day-bg min-h-dvh p-4 text-ink";
const h = "font-display font-black text-crimson-dark";

/** Admin panel: every child with play details, filters by region, totals per diocese. Access is checked by /api/admin. */
export default function Admin() {
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [meta, setMeta] = useState<{ accounts: number; daily: Record<number, { tasks: number; steps: number }> }>({ accounts: 0, daily: {} });
  const [status, setStatus] = useState<"loading" | "signin" | "denied" | "error" | "ok">("loading");
  const [error, setError] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [f, setFilter] = useState({ diocese: "", mekhala: "", shakha: "", q: "" });
  const [pg, setPg] = useState(0);
  const [groupBy, setGroupBy] = useState<"diocese" | "mekhala" | "shakha">("diocese");
  const setF = (v: typeof f) => (setFilter(v), setPg(0));

  const load = useCallback(async () => {
    if (!supabase) return setStatus("error"), setError("Supabase is not configured (demo mode).");
    const token = (await supabase.auth.getSession()).data.session?.access_token;
    if (!token) return setStatus("signin");
    const res = await fetch("/api/admin", { headers: { Authorization: `Bearer ${token}` } });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) return setStatus("signin");
    if (res.status === 403) return setStatus("denied");
    if (!res.ok) return setStatus("error"), setError(body.error ?? `HTTP ${res.status}`);
    setRows(body.rows);
    setMeta({ accounts: body.accounts, daily: body.daily ?? {} });
    setStatus("ok");
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load() fetches the session and the rows; the demo-mode error is its only state set before an await
  useEffect(() => void load(), [load]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    const id = readId(login);
    if (!id || !supabase) return setError("Enter an email or phone number.");
    const { error } = await supabase.auth.signInWithPassword({ email: "email" in id ? id.email : phoneEmail(id.phone), password });
    if (error) return setError(error.message);
    setError("");
    load();
  }
  async function signOut() {
    await supabase?.auth.signOut();
    setRows(null);
    setStatus("signin");
  }

  const val = (v: string | null) => v ?? NONE;
  const opts = (key: "diocese" | "mekhala" | "shakha", within: AdminRow[]) => [...new Set(within.map((r) => val(r[key])))].sort();
  const byDiocese = (rows ?? []).filter((r) => !f.diocese || val(r.diocese) === f.diocese);
  const byMekhala = byDiocese.filter((r) => !f.mekhala || val(r.mekhala) === f.mekhala);
  const shown = byMekhala.filter(
    (r) => (!f.shakha || val(r.shakha) === f.shakha) && (!f.q || `${r.child} ${r.account}`.toLowerCase().includes(f.q.toLowerCase())),
  );
  const totals = useMemo(() => {
    const m = new Map<string, { xp: number; children: number; days: number }>();
    for (const r of rows ?? []) {
      const t = m.get(val(r.diocese)) ?? { xp: 0, children: 0, days: 0 };
      m.set(val(r.diocese), { xp: t.xp + r.xp, children: t.children + 1, days: t.days + r.days });
    }
    return [...m].sort((a, b) => b[1].xp - a[1].xp);
  }, [rows]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const p = Math.min(pg, pages - 1);
  // Children who finished each day's mission, per region, over the filtered children.
  const allDays = [...new Set(shown.flatMap((r) => r.doneDays))].sort((a, b) => a - b);
  const perDay = new Map<string, { children: number; days: Map<number, number> }>();
  for (const r of shown) {
    const g = perDay.get(val(r[groupBy])) ?? { children: 0, days: new Map() };
    g.children++;
    for (const d of r.doneDays) g.days.set(d, (g.days.get(d) ?? 0) + 1);
    perDay.set(val(r[groupBy]), g);
  }
  const perDayRows = [...perDay].sort((a, b) => b[1].children - a[1].children);

  if (status === "loading") return <main className={page}>Loading…</main>;
  if (status === "signin")
    return (
      <main className={`${page} flex items-center justify-center`}>
        <div className={`${parch} w-full max-w-sm p-6`}>
        <h1 className={`${h} mb-4 text-center text-3xl`}>Admin sign in</h1>
        <form onSubmit={signIn} className="flex flex-col gap-3">
          <input className={box} placeholder="Email or phone" autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} />
          <input className={box} type="password" placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className={redBtn}>Sign in</button>
          {error && <p role="alert" className="text-crimson">{error}</p>}
        </form>
        </div>
      </main>
    );
  if (status === "denied" || status === "error")
    return (
      <main className={page}>
        <div className={`${parch} mx-auto max-w-sm p-6`}>
        <p role="alert" className="mb-3">{status === "denied" ? "This account is not an admin." : `Error: ${error}`}</p>
        <button onClick={signOut} className="underline">Sign in with another account</button>
        </div>
      </main>
    );

  const sel = (key: "diocese" | "mekhala" | "shakha", label: string, within: AdminRow[], reset: Partial<typeof f>) => (
    <label className="flex flex-col text-sm">
      {label}
      <select className={box} value={f[key]} onChange={(e) => setF({ ...f, ...reset, [key]: e.target.value })}>
        <option value="">All</option>
        {opts(key, within).map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <main className={page}><div className="mx-auto max-w-6xl">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-4xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">Admin</h1>
        <div className="flex gap-2">
          <Link href="/admin/points" className={`${parch} px-4 py-2 font-bold`}>Points explainer</Link>
          <button onClick={signOut} className={`${parch} px-4 py-2 font-bold`}>Sign out</button>
        </div>
      </header>

      <Insights rows={rows ?? []} totals={totals} {...meta} />

      <section className={`${parch} mb-6 p-5`}>
        <h2 className={`${h} mb-3 text-2xl`}>Points per diocese</h2>
        <table className="w-full border-collapse text-sm">
          <thead><tr className="text-left"><th className="pr-6">Diocese</th><th className="pr-6 text-right">Children</th><th className="pr-6 text-right">Days done</th><th className="text-right">XP</th></tr></thead>
          <tbody>
            {totals.map(([d, t]) => (
              <tr key={d} className="border-t border-rim/40"><td className="pr-6">{d}</td><td className="pr-6 text-right">{t.children}</td><td className="pr-6 text-right">{t.days}</td><td className="text-right font-bold">{t.xp}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${parch} p-5`}>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          {sel("diocese", "Diocese", rows ?? [], { mekhala: "", shakha: "" })}
          {sel("mekhala", "Mekhala", byDiocese, { shakha: "" })}
          {sel("shakha", "Shakha", byMekhala, {})}
          <label className="flex flex-col text-sm">
            Search
            <input className={box} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Name, email, phone" />
          </label>
          <span className="font-bold">{shown.length} children · {shown.reduce((n, r) => n + r.xp, 0)} XP</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left">
                {["Child", "Account", "Diocese", "Mekhala", "Shakha", "Days", "Steps", "XP"].map((h, i) => <th key={h} className={`border-b-2 border-rim p-2 font-display text-crimson-dark ${i > 4 ? "text-right" : ""}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.slice(p * PAGE, (p + 1) * PAGE).map((r) => (
                <tr key={r.id} className="border-b border-rim/40 odd:bg-white/40">
                  <td className="p-2">{r.child}</td><td className="p-2">{r.account}</td>
                  <td className="p-2">{val(r.diocese)}</td><td className="p-2">{val(r.mekhala)}</td><td className="p-2">{val(r.shakha)}</td>
                  <td className="p-2 text-right">{r.days}</td><td className="p-2 text-right">{r.steps}</td><td className="p-2 text-right font-bold">{r.xp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <nav className="mt-3 flex items-center justify-center gap-3" aria-label="Pages">
          <button className={`${parch} px-3 py-1 font-bold disabled:opacity-40`} disabled={p === 0} onClick={() => setPg(p - 1)}>‹ Prev</button>
          <span>Page {p + 1} of {pages} · {shown.length ? p * PAGE + 1 : 0}–{Math.min((p + 1) * PAGE, shown.length)} of {shown.length}</span>
          <button className={`${parch} px-3 py-1 font-bold disabled:opacity-40`} disabled={p >= pages - 1} onClick={() => setPg(p + 1)}>Next ›</button>
        </nav>
      </section>

      <section className={`${parch} mt-6 p-5`}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className={`${h} text-2xl`}>Children done per day</h2>
          <label className="flex flex-col text-sm">
            Group by
            <select className={box} value={groupBy} onChange={(e) => setGroupBy(e.target.value as typeof groupBy)}>
              <option value="diocese">Diocese</option>
              <option value="mekhala">Mekhala</option>
              <option value="shakha">Shakha (church)</option>
            </select>
          </label>
        </div>
        <p className="mb-2 text-sm text-ink-soft">Uses the filters above. Each cell: children who finished that day&apos;s mission.</p>
        <h3 className="mb-2 font-display text-lg font-black text-crimson-dark">Participation</h3>
        <div className="mb-4">
          {allDays.length ? (
            <LineChart total={shown.length} items={allDays.map((d) => [d, shown.filter((r) => r.doneDays.includes(d)).length])} />
          ) : <p className="text-ink-soft">No missions done yet.</p>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left">
                {[groupBy === "shakha" ? "Shakha" : groupBy === "mekhala" ? "Mekhala" : "Diocese", "Children", ...allDays.map((d) => `Day ${d}`)].map((c, i) => (
                  <th key={c} className={`whitespace-nowrap border-b-2 border-rim p-2 font-display text-crimson-dark ${i ? "text-right" : ""}`}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perDayRows.map(([name, g]) => (
                <tr key={name} className="border-b border-rim/40 odd:bg-white/40">
                  <td className="p-2">{name}</td>
                  <td className="p-2 text-right">{g.children}</td>
                  {allDays.map((d) => <td key={d} className="p-2 text-right font-bold">{g.days.get(d) ?? 0}</td>)}
                </tr>
              ))}
              <tr className="border-t-2 border-rim font-bold">
                <td className="p-2">Total</td>
                <td className="p-2 text-right">{shown.length}</td>
                {allDays.map((d) => <td key={d} className="p-2 text-right">{shown.filter((r) => r.doneDays.includes(d)).length}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div></main>
  );
}

const Tile = ({ label, value }: { label: string; value: number | string }) => (
  <div className={`${parch} p-4`}>
    <div className="text-sm text-ink-soft">{label}</div>
    <div className="font-display text-3xl font-black text-crimson-dark">{value}</div>
  </div>
);

/** Bar rows: label, a bar scaled to the largest value, and the value. */
const Bars = ({ items }: { items: [string, number][] }) => {
  const max = Math.max(1, ...items.map(([, v]) => v));
  return (
    <div className="flex flex-col gap-1 text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[8rem_1fr_3.5rem] items-center gap-2">
          <span className="truncate">{k}</span>
          <span className="h-3 rounded-full bg-gradient-to-r from-[#d8333a] to-crimson-dark" style={{ width: `${(v / max) * 100}%`, minWidth: v ? 4 : 0 }} />
          <span className="text-right font-bold">{v}</span>
        </div>
      ))}
    </div>
  );
};

/** Line chart: days along the bottom, children done up the side. Hover a point for its count and share. */
function LineChart({ items, total }: { items: [number, number][]; total: number }) {
  const W = 640, H = 240, L = 44, R = 16, T = 16, B = 32;
  const top = Math.max(1, ...items.map(([, v]) => v));
  const step = 10 ** Math.floor(Math.log10(top));
  const max = Math.ceil(top / step) * step;
  const x = (i: number) => L + (items.length > 1 ? (i * (W - L - R)) / (items.length - 1) : (W - L - R) / 2);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  const last = items.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Children done per day: ${items.map(([d, v]) => `day ${d} ${v}`).join(", ")}`}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} className="stroke-rim/40" strokeWidth={1} />
          <text x={L - 6} y={y(max * f)} dy="0.35em" textAnchor="end" className="fill-ink-soft text-[11px]">{Math.round(max * f)}</text>
        </g>
      ))}
      {items.map(([d], i) => (
        <text key={d} x={x(i)} y={H - 10} textAnchor="middle" className="fill-ink-soft text-[11px]">Day {d}</text>
      ))}
      <polyline points={items.map(([, v], i) => `${x(i)},${y(v)}`).join(" ")} fill="none" className="stroke-crimson-dark" strokeWidth={2} strokeLinejoin="round" />
      {items.map(([d, v], i) => (
        <g key={d}>
          <circle cx={x(i)} cy={y(v)} r={4} className="fill-crimson-dark stroke-white" strokeWidth={2} />
          <circle cx={x(i)} cy={y(v)} r={14} fill="transparent"><title>{`Day ${d}: ${v} children (${pct(v)}%)`}</title></circle>
        </g>
      ))}
      {last >= 0 && (
        <text x={x(last)} y={y(items[last][1]) - 10} textAnchor={last ? "end" : "middle"} className="fill-ink text-[12px] font-bold">
          {items[last][1]} ({pct(items[last][1])}%)
        </text>
      )}
    </svg>
  );
}

/** Headline numbers, XP by diocese and missions per day. */
function Insights({ rows, totals, accounts, daily }: {
  rows: AdminRow[];
  totals: [string, { xp: number; children: number; days: number }][];
  accounts: number;
  daily: Record<number, { tasks: number; steps: number }>;
}) {
  const active = rows.filter((r) => r.days + r.steps > 0).length;
  const xp = rows.reduce((n, r) => n + r.xp, 0);
  const days = rows.reduce((n, r) => n + r.days, 0);
  const noRegion = rows.filter((r) => !r.shakha).length;
  const perDay = Object.entries(daily).sort((a, b) => +a[0] - +b[0]);
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Tile label="Accounts" value={accounts} />
        <Tile label="Children" value={rows.length} />
        <Tile label="Playing" value={`${active} (${rows.length ? Math.round((active / rows.length) * 100) : 0}%)`} />
        <Tile label="Missions done" value={days} />
        <Tile label="Total XP" value={xp} />
        <Tile label="No shakha set" value={noRegion} />
      </div>
      <div className="mb-6 grid gap-6 md:grid-cols-2">
        <section className={`${parch} p-5`}>
          <h2 className="mb-3 font-display text-2xl font-black text-crimson-dark">XP by diocese</h2>
          <Bars items={totals.map(([d, t]) => [d, t.xp])} />
        </section>
        <section className={`${parch} p-5`}>
          <h2 className="mb-3 font-display text-2xl font-black text-crimson-dark">Missions per day</h2>
          {perDay.length ? <Bars items={perDay.map(([d, v]) => [`Day ${d}`, v.tasks])} /> : <p className="text-ink-soft">No missions done yet.</p>}
        </section>
      </div>
    </>
  );
}
