"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AdminRow } from "@/app/api/admin/route";
import { supabase } from "@/lib/data";
import { phoneEmail, readId } from "@/lib/loginId";
import { parch, redBtn } from "@/lib/ui";

const NONE = "(none)";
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
  const [f, setF] = useState({ diocese: "", mekhala: "", shakha: "", q: "" });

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
        <button onClick={signOut} className={`${parch} px-4 py-2 font-bold`}>Sign out</button>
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
                {["Child", "Account", "Diocese", "Mekhala", "Shakha", "Days", "Steps", "XP"].map((h) => <th key={h} className="border-b-2 border-rim p-2 font-display text-crimson-dark">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-rim/40 odd:bg-white/40">
                  <td className="p-2">{r.child}</td><td className="p-2">{r.account}</td>
                  <td className="p-2">{val(r.diocese)}</td><td className="p-2">{val(r.mekhala)}</td><td className="p-2">{val(r.shakha)}</td>
                  <td className="p-2 text-right">{r.days}</td><td className="p-2 text-right">{r.steps}</td><td className="p-2 text-right font-bold">{r.xp}</td>
                </tr>
              ))}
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
