"use client";

import { useProgress } from "@react-three/drei";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CloseIcon, HomeIcon, roundBtn } from "@/components/day";
import { PrayerSheet } from "@/components/PrayerSheet";
import { ShopTask } from "@/components/tasks/ShopTask";
import { useXpPop } from "@/components/XpPop";
import { LoadingScreen } from "@/components/world/Loading";
import { asset } from "@/lib/asset";
import { helpTree, loadDioceseTree } from "@/lib/data";
import { ITEM_KINDS, PRAYERS_PER_HELP, helpOpen, item, treeVisible, type DioceseTree, type ItemKind, type TaskKind } from "@/lib/dioceseTree";
import { daysToChristmas } from "@/lib/game/unlock";
import { TREE_HELPS_A_DAY, TREE_XP } from "@/lib/game/xp";
import { useT } from "@/lib/i18n";
import { Plank, ShelfLabel, Stall, StallTab } from "@/components/world/ShopStall";
import { pill, redBtn } from "@/lib/ui";
import { useChild } from "@/lib/useChild";

const TreeScene = dynamic(() => import("@/components/world/TreeScene"), { ssr: false });

const TASK_NAME = { scramble: "taskScramble", quiz: "taskQuiz", jigsaw: "taskJigsaw", prayer: "taskPrayer" } as const satisfies Record<TaskKind, string>;
const SHELVES = [
  { task: "prayer", icon: "🙏", label: "shelfPrayer" },
  { task: "scramble", icon: "📜", label: "shelfScramble" },
  { task: "jigsaw", icon: "🧩", label: "shelfJigsaw" },
] as const satisfies { task: TaskKind; icon: string; label: string }[]; // no quiz shelf: quiz items are not sold any more
// Night backdrop: wide picture on landscape screens, tall on portrait.
// shortcut: portrait falls back to the wide picture, cropped, until public/bg/tree-night.webp is added; then drop that second url.
const BG = {
  "--bg-wide": `url(${asset("/bg/tree-wide-night.webp")})`,
  "--bg-tall": `url(${asset("/bg/tree-night.webp")}), url(${asset("/bg/tree-wide-night.webp")})`,
} as CSSProperties;
const CANDY = "repeating-linear-gradient(-45deg, #d8333a 0 6px, #fff 6px 12px)";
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
  const xpPop = useXpPop();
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
  const shopSoon = !treeVisible(campaign); // the tree shows from now; the shop opens on 19 Dec
  const open = helpOpen(campaign);
  const lockedDays = daysToChristmas(campaign) - 6;

  /** One help. Throws the server's message so the caller can show it; the prayer sheet shows its own retry. */
  async function help(kind: ItemKind) {
    const { hung, xp } = await helpTree(child!, kind);
    if (xp) xpPop.pop(`+${xp} XP`);
    setNote(hung ? fmt(t.shopHung, { item: item(kind).name[lang] }) : t.shopAdded);
    reload();
  }
  function helpGame(kind: ItemKind) {
    if (helping.current) return;
    helping.current = true;
    setTask(null);
    help(kind).catch((e: Error) => setNote(e.message.includes("too fast") ? t.shopTooFast : t.shopError));
  }

  const status = shopSoon ? `🔒 ${lockedDays === 1 ? t.shopLockedOne : fmt(t.shopLocked, { n: lockedDays })}` : !open ? t.shopClosed : null;
  const current = task && item(task.kind);

  return (
    <main className="relative isolate h-dvh overflow-hidden bg-[#1b2350] bg-(image:--bg-tall) bg-cover bg-bottom select-none landscape:bg-(image:--bg-wide)" style={BG}>
      {tree && <TreeCover />}
      <div className="absolute inset-0 z-0">{tree && <TreeScene placed={tree.placed} label={fmt(t.dioceseOf, { name: tree.name })} />}</div>

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
        <header className="pointer-events-auto flex flex-wrap items-center gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Link href="/home" className={`${pill} px-3 text-sm`}>
            <HomeIcon width={20} height={20} strokeWidth={2.5} aria-hidden />
            {t.dashboard}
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

        {!shop &&
          (tree === null || status ? (
            <div className="pointer-events-auto mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-3 self-center rounded-2xl border-[3px] border-rim bg-gradient-to-b from-[#fffaf0] to-parchment p-3 text-center text-ink shadow-lg sm:w-md">
              {tree === null ? (
                <>
                  <p>{t.noDiocese}</p>
                  <Link href="/children" className={redBtn}>
                    {t.chooseParish}
                  </Link>
                </>
              ) : (
                <p className="font-display text-lg font-bold">{status}</p>
              )}
            </div>
          ) : (
            <>
              <StallTab label={t.shopTab} ariaLabel={t.shop} onClick={() => setShop(true)} />
              {note && (
                <div className="pointer-events-auto mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] self-center">
                  <Note>{note}</Note>
                </div>
              )}
            </>
          ))}
      </div>

      {shop && tree && open && (
        <section role="dialog" aria-label={t.shop} className="absolute inset-x-0 bottom-0 z-20">
          <Stall
            title={t.shop}
            className="max-h-[72dvh]"
            bodyClassName="overflow-hidden"
            action={
              <button type="button" aria-label={t.close} className={roundBtn} onClick={() => setShop(false)}>
                <CloseIcon width={24} height={24} strokeWidth={3} />
              </button>
            }
          >
            {note && <Note>{note}</Note>}
            <p className="text-center text-sm font-semibold text-balance text-white">⭐ {fmt(t.ptTree, { n: TREE_XP, k: TREE_HELPS_A_DAY })}</p>
            <div className="-mx-3 flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pt-2 pb-1">
              {SHELVES.map(({ task: kind, icon, label }) => (
                <section key={kind} className="flex flex-col gap-2.5">
                  <ShelfLabel icon={icon}>{t[label]}</ShelfLabel>
                  <ul className="grid grid-cols-2 gap-2.5">
                    {ITEM_KINDS.filter((k) => item(k).task === kind).map((k) => {
                      const it = item(k);
                      const { progress = 0, done = 0 } = tree.items[k] ?? {};
                      const pct = Math.round((progress / it.goal) * 100);
                      return (
                        <li key={k} className="relative flex flex-col items-center gap-1.5 rounded-2xl border-[3px] border-rim bg-gradient-to-b from-[#fffaf0] to-parchment p-2 pt-3 text-center text-ink shadow-[0_4px_0_#b8863a]">
                          {done > 0 && (
                            <span className="absolute -top-2 -right-1.5 rounded-full border-2 border-[#f5c542] bg-[#2f7a4f] px-2 py-0.5 text-xs leading-tight font-bold text-white shadow">
                              {fmt(t.hungCount, { n: done })}
                            </span>
                          )}
                          <img src={asset(`/shop/${k}.webp`)} alt="" width={256} height={256} loading="lazy" decoding="async" className="size-20 object-contain drop-shadow" />
                          <p className="font-display text-lg leading-tight font-bold break-words">{it.name[lang]}</p>
                          <p className="flex -rotate-2 items-center gap-1.5 rounded-lg border border-[#d9b878] bg-[#fff3d6] py-1 pr-2 pl-1.5 text-left text-xs leading-tight font-semibold text-ink-soft shadow-sm">
                            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[#b98a45]" />
                            <span aria-hidden>{icon}</span>
                            {t[TASK_NAME[it.task]]}
                          </p>
                          <div
                            role="progressbar"
                            aria-label={it.name[lang]}
                            aria-valuemin={0}
                            aria-valuemax={it.goal}
                            aria-valuenow={progress}
                            className="mt-0.5 h-3 w-full overflow-hidden rounded-full border border-[#e0c48a] bg-white shadow-[inset_0_1px_2px_rgba(60,30,5,0.15)]"
                          >
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: CANDY }} />
                          </div>
                          <p className="text-sm font-bold tabular-nums text-ink-soft">{fmt(t.progress, { n: progress, goal: it.goal })}</p>
                          <button
                            type="button"
                            className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-full border-2 border-[#5a0e12]/50 bg-gradient-to-b from-[#d8333a] to-crimson-dark font-display text-lg font-bold text-white shadow-[0_3px_0_#5a0e12] transition active:translate-y-0.5 active:shadow-[0_1px_0_#5a0e12]"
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
                  <Plank />
                </section>
              ))}
            </div>
          </Stall>
        </section>
      )}

      {xpPop.node}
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

/** Loading screen until the tree model and its ornaments have downloaded; once gone it stays gone. */
function TreeCover() {
  const { active, progress } = useProgress();
  const [done, setDone] = useState(false);
  if (!done && !active && progress === 100) setDone(true); // derived during render: stays true once reached
  return done ? null : <LoadingScreen stage="tree" />;
}

/** Thank-you message after a help: a green ribbon with a bell. */
function Note({ children }: { children: string }) {
  return (
    <p role="status" className="rounded-full border-2 border-[#f5c542] bg-gradient-to-b from-[#3d8f5f] to-[#24603d] px-4 py-2 text-center font-display font-bold text-balance text-white shadow-[0_3px_0_#174028]">
      <span aria-hidden>🔔 </span>
      {children}
    </p>
  );
}
