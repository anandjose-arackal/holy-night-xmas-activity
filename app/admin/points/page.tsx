"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminRow, StepXp } from "@/app/api/admin/route";
import { supabase } from "@/lib/data";
import { longestRun, STREAK_BONUS } from "@/lib/game/xp";
import { admin } from "@/lib/ui";

const NONE = "(none)";
const PAGE = 50;
const { box, card, btn, page, h } = admin;
const val = (v: string | null) => v ?? NONE;

/** Points explainer: every child by XP, filtered by region and name; open a child to see how the XP adds up. */
export default function Points() {
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [error, setError] = useState("");
  const [f, setFilter] = useState({ diocese: "", mekhala: "", shakha: "", q: "" });
  const [pg, setPg] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const setF = (v: typeof f) => (setFilter(v), setPg(0));

  useEffect(() => {
    (async () => {
      const token = (await supabase?.auth.getSession())?.data.session?.access_token;
      if (!token) return setError("signin");
      const res = await fetch("/api/admin", { headers: { Authorization: `Bearer ${token}` } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return setError(res.status === 401 || res.status === 403 ? "signin" : (body.error ?? `HTTP ${res.status}`));
      setRows((body.rows as AdminRow[]).sort((a, b) => b.xp - a.xp));
    })();
  }, []);

  if (error)
    return (
      <main className={page}>
        <div className={`${card} mx-auto max-w-sm p-6`}>
          <p role="alert" className="mb-3">{error === "signin" ? "Sign in with an admin account first." : `Error: ${error}`}</p>
          <Link href="/admin" className="underline">Go to Admin</Link>
        </div>
      </main>
    );
  if (!rows) return <main className={page}>Loading…</main>;

  const opts = (key: "diocese" | "mekhala" | "shakha", within: AdminRow[]) => [...new Set(within.map((r) => val(r[key])))].sort();
  const byDiocese = rows.filter((r) => !f.diocese || val(r.diocese) === f.diocese);
  const byMekhala = byDiocese.filter((r) => !f.mekhala || val(r.mekhala) === f.mekhala);
  const shown = byMekhala.filter((r) => (!f.shakha || val(r.shakha) === f.shakha) && (!f.q || r.child.toLowerCase().includes(f.q.toLowerCase())));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const p = Math.min(pg, pages - 1);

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
    <main className={page}><div className="mx-auto max-w-4xl">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Points explainer</h1>
        <Link href="/admin" className={btn}>‹ Admin</Link>
      </header>

      <section className={`${card} p-5`}>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          {sel("diocese", "Diocese", rows, { mekhala: "", shakha: "" })}
          {sel("mekhala", "Mekhala", byDiocese, { shakha: "" })}
          {sel("shakha", "Shakha (church)", byMekhala, {})}
          <label className="flex flex-col text-sm">
            Name
            <input className={box} type="search" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search a child" />
          </label>
          <span className="font-bold">{shown.length} {shown.length === 1 ? "child" : "children"}</span>
        </div>

        <ul className="flex flex-col">
          {shown.slice(p * PAGE, (p + 1) * PAGE).map((r) => {
            const isOpen = open === r.id;
            return (
              <li key={r.id} className="border-b border-slate-100">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : r.id)}
                  className="grid w-full grid-cols-[2.5rem_1fr_auto_auto] items-center gap-3 p-2 text-left hover:bg-slate-50"
                >
                  <span className="text-slate-500">#{rows.indexOf(r) + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{r.child}</span>
                    <span className="block truncate text-xs text-slate-500">{[r.shakha, r.mekhala, r.diocese].filter(Boolean).join(" · ") || NONE}</span>
                  </span>
                  <span className="text-sm whitespace-nowrap">🔥 {longestRun(r.onTimeDays)} days</span>
                  <span className="font-semibold whitespace-nowrap tabular-nums text-indigo-700">{r.xp} XP {isOpen ? "▴" : "▾"}</span>
                </button>
                {isOpen && <Breakdown r={r} />}
              </li>
            );
          })}
        </ul>

        <nav className="mt-3 flex items-center justify-center gap-3" aria-label="Pages">
          <button className={btn} disabled={p === 0} onClick={() => setPg(p - 1)}>‹ Prev</button>
          <span>Page {p + 1} of {pages}</span>
          <button className={btn} disabled={p >= pages - 1} onClick={() => setPg(p + 1)}>Next ›</button>
        </nav>
      </section>
    </div></main>
  );
}

/** A small grey line under a number, so the numbers in a column line up. */
const Note = ({ children }: { children: React.ReactNode }) => <span className="block text-xs text-slate-500">{children}</span>;

const MASS ={ 30: "church", 15: "at home", 10: "old tick" } as Record<number, string>;

/** One child's XP, day by day, then missions and the streak bonus: the same sum as lib/admin.ts score(). */
function Breakdown({ r }: { r: AdminRow }) {
  const [stepXp, setStepXp] = useState<StepXp[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    (async () => {
      const token = (await supabase?.auth.getSession())?.data.session?.access_token;
      const res = await fetch(`/api/admin?child=${encodeURIComponent(r.id)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setStepXp((await res.json()).stepXp);
    })().catch(() => setFailed(true));
  }, [r.id]);
  if (failed) return <p role="alert" className="px-2 pb-3 text-sm text-red-700">Could not load this child&apos;s steps.</p>;
  if (!stepXp) return <p className="px-2 pb-3 text-sm text-slate-500">Loading…</p>;
  const days = [...new Set([...stepXp.map((s) => s.day), ...r.doneDays])].sort((a, b) => a - b);
  const cell = (d: number, test: (step: string) => boolean) => stepXp.filter((s) => s.day === d && test(s.step)).reduce((n, s) => n + s.xp, 0);
  const known = ["read", "mass", "story", "pray", "chest", "tree", "relay"];
  const stepTotal = stepXp.reduce((n, s) => n + s.xp, 0);
  const missions = 20 * r.doneDays.length;
  const run = longestRun(r.onTimeDays);
  const bonuses = STREAK_BONUS.filter(([n]) => run >= n);
  const bonus = r.xp - stepTotal - missions; // what score() added for the streak
  const dayTotals = days.map((d) => cell(d, () => true) + (r.doneDays.includes(d) ? 20 : 0));
  const other = (s: string) => !known.includes(s) && !s.startsWith("share") && !s.startsWith("hunt:");
  const hasOther = stepXp.some((s) => other(s.step));

  if (!days.length) return <p className="px-2 pb-3 text-sm text-slate-500">No steps or missions yet.</p>;
  return (
    <div className="px-2 pb-4">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm whitespace-nowrap">
          <thead>
            <tr>
              {["Day", "Mission", "Read", "Mass", "Story", "Prayer", "Shares", "Gift chest", "Treasure hunt", "Diocese tree", "Bible relay", ...(hasOther ? ["Other"] : []), "Day total"].map((c) => (
                <th key={c} className="border-b border-slate-200 p-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => {
              const mass = cell(d, (s) => s === "mass");
              const shares = stepXp.filter((s) => s.day === d && s.step.startsWith("share"));
              return (
                <tr key={d} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-2 text-center">{d}</td>
                  <td className="p-2 text-center">{r.doneDays.includes(d) ? <>20<Note>{r.onTimeDays.includes(d) ? "on time" : "late"}</Note></> : "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s === "read") || "–"}</td>
                  <td className="p-2 text-center">{mass ? <>{mass}<Note>{MASS[mass]}</Note></> : "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s === "story") || "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s === "pray") || "–"}</td>
                  <td className="p-2 text-center">{shares.length ? <>{shares.reduce((n, s) => n + s.xp, 0)}<Note>{shares.length} × 20</Note></> : "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s === "chest") || "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s.startsWith("hunt:")) || "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s === "tree") || "–"}</td>
                  <td className="p-2 text-center">{cell(d, (s) => s === "relay") || "–"}</td>
                  {hasOther && <td className="p-2 text-center">{cell(d, other) || "–"}</td>}
                  <td className="p-2 text-center font-bold">{dayTotals[i]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="font-bold">Days</dt>
        <dd>{dayTotals.join(" + ")} = <b>{stepTotal + missions}</b> (steps {stepTotal} + missions {r.doneDays.length} × 20)</dd>
        <dt className="font-bold">Streak bonus</dt>
        <dd>
          Longest run of missions done on their own day (India time): {run} {run === 1 ? "day" : "days"}
          {bonuses.length ? ` → ${bonuses.map(([n, x]) => `${n}-day ${x}`).join(" + ")}` : " (bonus starts at 3)"} = <b>{bonus}</b>
        </dd>
        <dt className={`${h} text-base`}>Total</dt>
        <dd className={`${h} text-base`}>{stepTotal + missions} + {bonus} = {r.xp} XP</dd>
      </dl>
    </div>
  );
}
