"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CloseIcon, HomeIcon, roundBtn } from "@/components/day";
import { PrayerSheet } from "@/components/PrayerSheet";
import { ShopTask } from "@/components/tasks/ShopTask";
import { LoadingScreen } from "@/components/world/Loading";
import { OrnamentIcon } from "@/components/world/OrnamentIcon";
import { helpTree, loadDioceseTree } from "@/lib/data";
import { ITEM_KINDS, MAX_BULBS, PRAYERS_PER_HELP, helpOpen, item, treeVisible, type DioceseTree, type ItemKind, type TaskKind } from "@/lib/dioceseTree";
import { daysToChristmas } from "@/lib/game/unlock";
import { useT } from "@/lib/i18n";
import { pill, redBtn, sheet } from "@/lib/ui";
import { useChild } from "@/lib/useChild";

const TreeScene = dynamic(() => import("@/components/world/TreeScene"), { ssr: false });

const chip = "inline-flex min-h-11 items-center justify-center rounded-full border-2 border-rim bg-white/70 px-4 text-sm font-semibold text-ink transition active:scale-95 disabled:opacity-40";
const TASK_NAME = { scramble: "taskScramble", quiz: "taskQuiz", jigsaw: "taskJigsaw", prayer: "taskPrayer" } as const satisfies Record<TaskKind, string>;
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export default function TreePage() {
  const { t, lang } = useT();
  const ctx = useChild();
  const child = ctx?.child;
  const [tree, setTree] = useState<DioceseTree | null | undefined>(); // null = no diocese yet
  const [failed, setFailed] = useState(false);
  const [shop, setShop] = useState(false);
  const [task, setTask] = useState<{ kind: ItemKind; seed: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const helping = useRef(false); // one help per task, even if onDone fires twice

  const reload = useCallback(() => {
    if (child) loadDioceseTree(child).then(setTree, () => setFailed(true));
  }, [child]);
  useEffect(() => {
    reload();
    const id = setInterval(reload, 60_000); // other children are filling it too
    return () => clearInterval(id);
  }, [reload]);

  // Escape leaves a game (the prayer sheet has its own close button).
  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && item(task.kind).task !== "prayer" && setTask(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [task]);

  if (failed)
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p>{t.shopError}</p>
        <button type="button" className={redBtn} onClick={() => location.reload()}>
          {t.retry}
        </button>
      </main>
    );
  if (!ctx || !child || tree === undefined) return <LoadingScreen stage="data" />;
  const { campaign } = ctx;
  const visible = treeVisible(campaign);
  const open = helpOpen(campaign);
  const lockedDays = daysToChristmas(campaign) - 6;
  const bulbs = Math.min(MAX_BULBS, (tree?.items.lights?.done ?? 0) * 18);

  /** One help. Throws the server's message so the caller can show it; the prayer sheet shows its own retry. */
  async function help(kind: ItemKind) {
    const hung = await helpTree(child!, kind);
    setNote(hung ? fmt(t.shopHung, { item: item(kind).name[lang] }) : t.shopAdded);
    reload();
  }
  function helpGame(kind: ItemKind) {
    if (helping.current) return;
    helping.current = true;
    setTask(null);
    help(kind).catch((e: Error) => setNote(e.message.includes("too fast") ? t.shopTooFast : t.shopError));
  }

  const status = !visible ? `🔒 ${lockedDays === 1 ? t.shopLockedOne : fmt(t.shopLocked, { n: lockedDays })}` : !open ? t.shopClosed : null;
  const current = task && item(task.kind);

  return (
    <main className="relative isolate h-dvh overflow-hidden select-none">
      <div className="absolute inset-0 z-0">{visible && tree && <TreeScene placed={tree.placed} bulbs={bulbs} />}</div>

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
        <header className="pointer-events-auto flex flex-wrap items-center gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Link href="/home" aria-label={t.home} className={roundBtn}>
            <HomeIcon width={24} height={24} strokeWidth={2.5} />
          </Link>
          {tree && (
            <>
              <h1 className={`${pill} min-w-0 px-3 text-sm`}>
                <span className="truncate">{tree.name}</span>
              </h1>
              <p className="rounded-full bg-black/45 px-3 py-1 text-sm font-semibold text-white">
                {fmt(t.helpers, { n: tree.helpers })} · {fmt(t.onTree, { n: tree.placed.length })}
              </p>
            </>
          )}
        </header>

        {!shop && (
          <div className={`${sheet} items-center text-center`}>
            {note && (
              <p role="status" className="font-semibold text-crimson-dark">
                {note}
              </p>
            )}
            {tree === null ? (
              <>
                <p>{t.noDiocese}</p>
                <Link href="/children" className={redBtn}>
                  {t.chooseParish}
                </Link>
              </>
            ) : status ? (
              <p className="font-display text-lg font-bold">{status}</p>
            ) : (
              <button type="button" className={`${redBtn} w-full`} onClick={() => setShop(true)}>
                🎄 {t.shop}
              </button>
            )}
          </div>
        )}
      </div>

      {shop && tree && open && (
        <section role="dialog" aria-label={t.shop} className={`${sheet} absolute inset-x-0 bottom-0 z-20 max-h-[65dvh] overflow-y-auto`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-black text-crimson-dark">{t.shop}</h2>
            <button type="button" aria-label={t.close} className={roundBtn} onClick={() => setShop(false)}>
              <CloseIcon width={24} height={24} strokeWidth={3} />
            </button>
          </div>
          {note && (
            <p role="status" className="text-center text-sm font-semibold text-crimson-dark">
              {note}
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {ITEM_KINDS.map((k) => {
              const it = item(k);
              const { progress = 0, done = 0 } = tree.items[k] ?? {};
              const pct = Math.round((progress / it.goal) * 100);
              return (
                <li key={k} className="flex items-center gap-3 rounded-2xl border-2 border-rim bg-white/70 p-2">
                  <span className="relative shrink-0">
                    <OrnamentIcon kind={k} />
                    {done > 0 && (
                      <span className="absolute -top-1.5 -right-2 rounded-full bg-crimson px-1.5 text-xs font-bold text-white">×{done}</span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{it.name[lang]}</p>
                    <p className="text-xs text-ink-soft">{t[TASK_NAME[it.task]]}</p>
                    <div
                      role="progressbar"
                      aria-label={it.name[lang]}
                      aria-valuemin={0}
                      aria-valuemax={it.goal}
                      aria-valuenow={progress}
                      className="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/15"
                    >
                      <div className="h-full rounded-full bg-gradient-to-r from-[#d8333a] to-crimson-dark" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-0.5 text-xs tabular-nums text-ink-soft">{fmt(t.progress, { n: progress, goal: it.goal })}</p>
                  </div>
                  <button
                    type="button"
                    className={chip}
                    onClick={() => {
                      setNote(null);
                      helping.current = false;
                      setTask({ kind: k, seed: Date.now() });
                    }}
                  >
                    {t.shopGet}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {task && current?.task === "prayer" && current.prayer && (
        <PrayerSheet
          key={task.seed}
          set={[{ key: current.prayer, count: PRAYERS_PER_HELP }]}
          t={t}
          lang={lang}
          voiceOnly
          onSave={async (secs) => {
            if (secs == null) throw new Error("voice only"); // never: voiceOnly has no manual button
            await help(task.kind);
          }}
          onClose={() => setTask(null)}
        />
      )}
      {task && current && current.task !== "prayer" && (
        <ShopTask key={task.seed} task={current.task} seed={task.seed} lang={lang} onDone={() => helpGame(task.kind)} onCancel={() => setTask(null)} />
      )}
    </main>
  );
}
