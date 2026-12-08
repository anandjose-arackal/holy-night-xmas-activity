"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type Child, loadEarned, loadTree, saveTree } from "./data.ts";
import { MAX_ORNAMENTS, sanitize, type DecorKind, type TreeState } from "./tree.ts";
import type { Earned, ShopKind } from "./treeShop.ts";

/** One child's Christmas tree: load, debounced save, undo. Shared by the village and /tree; the pages keep their own drag and drop. */
export function useTreeEditor(child: Child | undefined, readDays: number[] | undefined) {
  const [tree, setTree] = useState<TreeState | null>(null);
  const [earned, setEarned] = useState<Earned | null>(null);
  const [history, setHistory] = useState<TreeState[]>([]);
  const dirty = useRef(false);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">("idle");

  // Load once per child, as soon as its read days are known.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!child || !readDays || loadedFor.current === child.id) return;
    loadedFor.current = child.id;
    let ignore = false; // a stale load (child changed meanwhile) never lands
    let done = false;
    // A failed load leaves the tree unset (nothing to save over), never an empty tree that would replace the saved one.
    Promise.all([loadTree(child.id), loadEarned(child.id)])
      .then(([saved, e]) => {
        if (ignore) return;
        setTree(sanitize(saved, readDays, e.counts));
        setEarned(e);
      })
      .catch(() => {
        if (ignore) return;
        loadedFor.current = null; // let a later re-run retry
        setSave("error");
      })
      .finally(() => (done = true));
    return () => {
      ignore = true;
      if (!done) loadedFor.current = null; // interrupted: the next run loads again
    };
  }, [child, readDays]);
  const reloadEarned = useCallback(async () => {
    if (child) setEarned(await loadEarned(child.id));
  }, [child]);

  /** Count an item earned just now when reloading fails. */
  const addEarned = useCallback((kind: ShopKind) => setEarned((e) => ({ counts: { ...e?.counts, [kind]: (e?.counts[kind] ?? 0) + 1 }, today: (e?.today ?? 0) + 1 })), []);

  const persist = useCallback(
    (state: TreeState) => {
      if (!child) return;
      setSave("saving");
      saveTree(child.id, state).then(
        () => setSave("saved"),
        () => setSave("error"), // never show "saved" for a write that did not land
      );
    },
    [child],
  );
  // Saves wait 0.7 s after the last change; one still waiting when the page closes runs then, never dropped.
  const pending = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => pending.current?.(), []);
  useEffect(() => {
    if (!tree || !dirty.current) return;
    const run = () => {
      pending.current = undefined;
      persist(tree);
    };
    pending.current = run;
    const id = setTimeout(run, 700);
    return () => clearTimeout(id);
  }, [tree, persist]);

  const change = useCallback(
    (next: (s: TreeState) => TreeState) => {
      if (!tree) return;
      setHistory((h) => [...h.slice(-29), tree]);
      dirty.current = true;
      setTree(next(tree));
    },
    [tree],
  );
  const place = useCallback(
    (k: DecorKind, a: number) =>
      change((s) => (a < 0 || s.items.length >= MAX_ORNAMENTS || s.items.some((i) => i.a === a) ? s : { ...s, items: [...s.items, { k, a }] })),
    [change],
  );
  const undo = useCallback(() => {
    const prev = history.at(-1);
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    dirty.current = true;
    setTree(prev);
  }, [history]);

  return { tree, earned, save, change, place, undo, canUndo: history.length > 0, reloadEarned, addEarned, persist };
}
