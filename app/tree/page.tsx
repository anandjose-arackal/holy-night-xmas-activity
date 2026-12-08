"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CloseIcon, HomeIcon, roundBtn } from "@/components/day";
import { ShopTask } from "@/components/tasks/ShopTask";
import { LoadingScreen } from "@/components/world/Loading";
import { OrnamentIcon } from "@/components/world/OrnamentIcon";
import { earnItem, loadProgress } from "@/lib/data";
import { daysToChristmas } from "@/lib/game/unlock";
import { useT } from "@/lib/i18n";
import { MAX_ORNAMENTS, ORNAMENT_KINDS, ornamentUnlocked, type DecorKind } from "@/lib/tree";
import { DAILY_LIMIT, OPENS_BEFORE_CHRISTMAS, SHOP_ITEMS, SHOP_KINDS, freeToHang, isShopKind, shopOpen, type ShopKind, type TaskKind } from "@/lib/treeShop";
import { pill, redBtn } from "@/lib/ui";
import { useChild } from "@/lib/useChild";
import { useTreeEditor } from "@/lib/useTreeEditor";
import { TREE_NAMES } from "@/lib/village/layout";

const TreeScene = dynamic(() => import("@/components/world/TreeScene"), { ssr: false });

const noop = () => {};
const chip = "inline-flex min-h-11 items-center justify-center rounded-full border-2 border-rim bg-white/70 px-4 text-sm font-semibold text-ink transition active:scale-95 disabled:opacity-40";
const slot = "relative flex size-14 items-center justify-center rounded-2xl border-2 border-rim bg-white/80 aria-pressed:border-crimson aria-pressed:ring-2 aria-pressed:ring-crimson disabled:opacity-40";
const TASK_NAME = { scramble: "taskScramble", quiz: "taskQuiz", jigsaw: "taskJigsaw", prayer: "taskPrayer" } as const satisfies Record<TaskKind, string>;

export default function TreePage() {
  const { t, lang } = useT();
  const ctx = useChild();
  const child = ctx?.child;
  const [readDays, setReadDays] = useState<number[] | undefined>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (child) loadProgress(child).then((p) => setReadDays(p.readDays), () => setFailed(true));
  }, [child]);
  const { tree, earned, save, change, place, undo, canUndo, reloadEarned, addEarned, persist } = useTreeEditor(child, readDays);

  const [armed, setArmed] = useState<DecorKind | null>(null);
  const [selected, setSelected] = useState(-1);
  const [shop, setShop] = useState(false);
  const [task, setTask] = useState<{ kind: ShopKind; seed: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const earning = useRef(false); // one earn per task attempt, even if onDone fires twice
  const [note, setNote] = useState<string | null>(null);

  // Escape leaves a task (ShopTask itself has no key handling).
  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setTask(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [task]);

  if (failed || (save === "error" && !tree))
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p>{t.saveFailed}</p>
        <button type="button" className={redBtn} onClick={() => location.reload()}>
          {t.retry}
        </button>
      </main>
    );
  if (!ctx || !child || !readDays || !tree) return <LoadingScreen stage="data" />;
  const { campaign } = ctx;
  const open = shopOpen(campaign);
  const lockedDays = daysToChristmas(campaign) - OPENS_BEFORE_CHRISTMAS;
  const free = freeToHang(earned?.counts ?? {}, tree.items);
  // A shop item stays armed only while one is left to hang.
  const hanging = armed && (!isShopKind(armed) || (free[armed] ?? 0) > 0) ? armed : null;
  const full = tree.items.length >= MAX_ORNAMENTS;
  const left = Math.max(0, DAILY_LIMIT - (earned?.today ?? DAILY_LIMIT));
  const readingKinds = ORNAMENT_KINDS.filter((k) => ornamentUnlocked(k, readDays));
  const shopKinds = SHOP_KINDS.filter((k) => (free[k] ?? 0) > 0);

  async function earn(kind: ShopKind) {
    if (earning.current) return;
    earning.current = true;
    setTask(null);
    setBusy(true);
    try {
      await earnItem(child!.id, kind);
      await reloadEarned().catch(() => addEarned(kind));
      setShop(false);
      setArmed(kind);
      setNote(t.shopEarned);
    } catch (e) {
      setNote(String((e as Error).message).includes("daily limit") ? t.shopLimit : t.shopError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative isolate h-dvh overflow-hidden select-none">
      <div className="absolute inset-0 z-0">
        <TreeScene
          tree={tree}
          readDays={readDays}
          selected={selected}
          onApi={noop}
          onTap={(a) => {
            if (!open) return;
            if (hanging && a >= 0) {
              place(hanging, a);
              setNote(null);
            } else setSelected(-1);
          }}
          onOrnamentDown={(a) => open && setSelected(a)}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
        <header className="pointer-events-auto flex items-center gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Link href="/home" aria-label={t.home} className={roundBtn}>
            <HomeIcon width={24} height={24} strokeWidth={2.5} />
          </Link>
          <p className={`${pill} min-w-0 px-3 text-sm`}>
            <span className="truncate">{child.nickname}</span>
          </p>
          <p role="status" className="ml-auto rounded-full bg-black/45 px-3 py-1 text-sm font-semibold text-white empty:hidden">
            {save === "saving" && t.saving}
            {save === "saved" && `✓ ${t.saved}`}
            {save === "error" && (
              <>
                {t.saveFailed}{" "}
                <button type="button" className="min-h-11 underline" onClick={() => persist(tree)}>
                  {t.retry}
                </button>
              </>
            )}
          </p>
        </header>

        {!open ? (
          <p className={`${pill} pointer-events-auto mx-auto mb-[max(1rem,env(safe-area-inset-bottom))] text-base`}>
            🔒 {lockedDays === 1 ? t.shopLockedOne : t.shopLocked.replace("{n}", String(lockedDays))}
          </p>
        ) : (
          !shop && (
            <nav aria-label={t.hang} className="pointer-events-auto mx-auto flex w-full max-w-md flex-col gap-2 rounded-t-[1.75rem] border-x-[3px] border-t-[3px] border-rim bg-gradient-to-b from-parchment to-parchment-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ink shadow-2xl">
              <p role="status" className="text-center text-sm text-ink-soft">
                {note ?? (full ? t.treeFull : hanging ? t.placing : t.hangHint)}
              </p>
              <ul className="flex gap-2 overflow-x-auto pb-1">
                {[...shopKinds, ...readingKinds].map((k) => {
                  const name = isShopKind(k) ? SHOP_ITEMS[k].name[lang] : TREE_NAMES[k][lang];
                  return (
                    <li key={k} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={hanging === k}
                        aria-label={name}
                        title={name}
                        disabled={full}
                        className={slot}
                        onClick={() => {
                          setNote(null);
                          setArmed((a) => (a === k ? null : k));
                        }}
                      >
                        <OrnamentIcon kind={k} />
                        {isShopKind(k) && (
                          <span className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-crimson text-xs font-bold text-white">{free[k]}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={`${redBtn} min-h-11! flex-1 text-lg!`} onClick={() => {
                    reloadEarned().catch(() => {}); // today may have rolled over at Kerala midnight
                    setShop(true);
                  }}>
                  🛍️ {t.shop}
                </button>
                {selected >= 0 && (
                  <button
                    type="button"
                    className={`${chip} border-crimson text-crimson`}
                    onClick={() => {
                      change((s) => ({ ...s, items: s.items.filter((i) => i.a !== selected) }));
                      setSelected(-1);
                    }}
                  >
                    {t.remove}
                  </button>
                )}
                <button
                  type="button"
                  className={chip}
                  disabled={!canUndo}
                  onClick={() => {
                    setSelected(-1);
                    undo();
                  }}
                >
                  {t.undo}
                </button>
              </div>
            </nav>
          )
        )}
      </div>

      {open && shop && (
        <section
          role="dialog"
          aria-label={t.shop}
          className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto flex max-h-[60dvh] max-w-md flex-col gap-3 overflow-y-auto rounded-t-[1.75rem] border-x-[3px] border-t-[3px] border-rim bg-gradient-to-b from-parchment to-parchment-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-black text-crimson-dark">{t.shop}</h2>
              <p className="text-sm text-ink-soft">{left > 0 ? t.shopLeft.replace("{n}", String(left)) : t.shopLimit}</p>
            </div>
            <button type="button" aria-label={t.close} className={roundBtn} onClick={() => setShop(false)}>
              <CloseIcon width={24} height={24} strokeWidth={3} />
            </button>
          </div>
          {note && (
            <p role="status" className="text-center text-sm font-semibold text-crimson">
              {note}
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {SHOP_KINDS.map((k) => (
              <li key={k} className="flex items-center gap-3 rounded-2xl border-2 border-rim bg-white/70 p-2">
                <OrnamentIcon kind={k} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{SHOP_ITEMS[k].name[lang]}</p>
                  <p className="text-sm text-ink-soft">{t[TASK_NAME[SHOP_ITEMS[k].task]]}</p>
                </div>
                <button
                  type="button"
                  className={chip}
                  disabled={busy || !earned || left === 0}
                  onClick={() => {
                    setNote(null);
                    earning.current = false;
                    setTask({ kind: k, seed: Date.now() });
                  }}
                >
                  {t.shopGet}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {task && (
        <ShopTask
          key={task.seed}
          task={SHOP_ITEMS[task.kind].task}
          seed={task.seed}
          lang={lang}
          onDone={() => earn(task.kind)}
          onCancel={() => setTask(null)}
        />
      )}
    </main>
  );
}
