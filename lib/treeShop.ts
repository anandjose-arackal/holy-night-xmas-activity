// Tree shop: bauble kinds a child earns by doing a task, and the rules around them.
// Every list of shop keys in SQL (supabase/migrations/027_tree_shop.sql) mirrors SHOP_ITEMS here. Change both together.
import { daysToChristmas, DEFAULT_CAMPAIGN, now, type Campaign } from "./game/unlock.ts";
import type { Lang } from "../content/missions.ts";
import { rng } from "./quiz.ts";
import type { Shape } from "./tree.ts";

export type TaskKind = "scramble" | "quiz" | "jigsaw" | "prayer";

export const SHOP_ITEMS = {
  silverball: { shape: "ball", color: "#c9ced6", task: "scramble", name: { en: "Silver bauble", ml: "വെള്ളി ബോൾ" } },
  pinkball: { shape: "ball", color: "#e48aa8", task: "quiz", name: { en: "Pink bauble", ml: "പിങ്ക് ബോൾ" } },
  purpleball: { shape: "ball", color: "#6b3f8f", task: "jigsaw", name: { en: "Purple bauble", ml: "പർപ്പിൾ ബോൾ" } },
  copperball: { shape: "ball", color: "#b8693a", task: "prayer", name: { en: "Copper bauble", ml: "ചെമ്പ് ബോൾ" } },
  tealball: { shape: "ball", color: "#2a8a8a", task: "quiz", name: { en: "Teal bauble", ml: "നീലപ്പച്ച ബോൾ" } },
} as const satisfies Record<string, { shape: Shape; color: string; model?: string; task: TaskKind; name: Record<Lang, string> }>;

export type ShopKind = keyof typeof SHOP_ITEMS;
export const SHOP_KINDS = Object.keys(SHOP_ITEMS) as ShopKind[];
export const isShopKind = (k: string): k is ShopKind => Object.hasOwn(SHOP_ITEMS, k);

export const DAILY_LIMIT = 5;
export const OPENS_BEFORE_CHRISTMAS = 7;
export const PRAYER_TIMES = 5;
export const PRAYER_GAP_MS = 3000;
export const QUIZ_QUESTIONS = 3;

export const shopOpen = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => daysToChristmas(c, d) <= OPENS_BEFORE_CHRISTMAS;

export type Counts = Partial<Record<ShopKind, number>>;
export type Earned = { counts: Counts; today: number };

/** Earned rows to counts per kind, plus how many were earned on `today` (a Kerala date, YYYY-MM-DD). */
export function tally(rows: { kind: string; on: string }[], today: string): Earned {
  const counts: Counts = {};
  let n = 0;
  for (const { kind, on } of rows) {
    if (!isShopKind(kind)) continue;
    counts[kind] = (counts[kind] ?? 0) + 1;
    if (on === today) n++;
  }
  return { counts, today: n };
}

/** Demo-mode earn, same rules as the earn_tree_item RPC: shop open, under the daily limit. Returns the new rows. */
export function demoEarn(rows: { kind: string; on: string }[], kind: ShopKind, today: string, open: boolean) {
  if (!open) throw new Error("shop closed");
  if (tally(rows, today).today >= DAILY_LIMIT) throw new Error("daily limit");
  return [...rows, { kind, on: today }];
}

/** Earned minus already hung, never below 0. */
export function freeToHang(counts: Counts, items: { k: string }[]): Counts {
  const free: Counts = { ...counts };
  for (const { k } of items) if (isShopKind(k) && free[k] !== undefined) free[k] = Math.max(0, free[k] - 1);
  return free;
}

/** Shuffled 0..8 for the jigsaw, never already solved. */
export function jigsawOrder(seed: number): number[] {
  const next = rng(seed);
  const a = Array.from({ length: 9 }, (_, i) => i);
  do for (let i = 8; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  while (a.every((v, i) => v === i));
  return a;
}
