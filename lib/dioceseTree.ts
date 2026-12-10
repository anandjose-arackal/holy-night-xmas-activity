// Diocese tree: every diocese fills one shared tree. Children add prayers (by voice) and games to shared goals;
// each finished goal hangs one item, top down, without limit. Help is open 19 to 25 Dec (Kerala time).
// Every list of item keys in SQL (supabase/migrations/027_diocese_tree.sql) mirrors TREE_ITEMS here. Change both together.
import { daysToChristmas, DEFAULT_CAMPAIGN, now, type Campaign } from "./game/unlock.ts";
import type { Lang } from "../content/missions.ts";
import type { PrayerKey } from "../content/prayers.ts";
import { rng } from "./quiz.ts";
import type { Shape } from "./tree.ts";

export type TaskKind = "scramble" | "quiz" | "jigsaw" | "prayer";
type V3 = [number, number, number];

type Item = {
  shape: Shape; // drawn while the model loads, and the icon in the shop
  color: string;
  model?: string; // under public/
  size?: number; // model size across, tree units (default 0.26, a bauble)
  tint?: string; // recolours the model
  task: TaskKind;
  prayer?: PrayerKey; // prayer items only
  goal: number;
  gapS: number; // speed check: a child's next help on this item no sooner than this
  name: Record<Lang, string>;
};

// Keys start with "d" where a village ornament already has the plain name.
export const TREE_ITEMS = {
  dstar: { shape: "star", color: "#ffd56b", model: "/models/star.glb", size: 0.34, task: "prayer", prayer: "unni_eesho", goal: 100, gapS: 19, name: { en: "Star", ml: "നക്ഷത്രം" } },
  lights: { shape: "ball", color: "#ffe08a", task: "prayer", prayer: "jmj", goal: 500, gapS: 19, name: { en: "Light string", ml: "ലൈറ്റ് മാല" } },
  dangel: { shape: "angel", color: "#f6eedc", model: "/models/angel.glb", size: 0.36, task: "prayer", prayer: "amme_ashraya", goal: 200, gapS: 12, name: { en: "Angel", ml: "മാലാഖ" } },
  deer: { shape: "ball", color: "#d6a443", model: "/models/reindeer.glb", size: 0.38, tint: "#d6a443", task: "prayer", prayer: "athmave_nirayane", goal: 200, gapS: 12, name: { en: "Golden deer", ml: "സ്വർണ്ണ മാൻ" } },
  santa: { shape: "ball", color: "#b02a32", model: "/models/santa.glb", size: 0.38, task: "prayer", prayer: "daiva_sneham", goal: 150, gapS: 19, name: { en: "Christmas papa", ml: "ക്രിസ്മസ് പാപ്പ" } },
  dflake: { shape: "snowflake", color: "#eef4ff", model: "/models/snowflake.glb", size: 0.3, task: "prayer", prayer: "daivame_karuna", goal: 100, gapS: 12, name: { en: "Snowflake", ml: "മഞ്ഞുതുള്ളി" } },
  dred: { shape: "ball", color: "#b02a32", model: "/models/ball-red.glb", task: "scramble", goal: 50, gapS: 10, name: { en: "Red bauble", ml: "ചുവന്ന ബോൾ" } },
  dgreen: { shape: "ball", color: "#2f7a4f", model: "/models/ball-green.glb", task: "scramble", goal: 50, gapS: 10, name: { en: "Green bauble", ml: "പച്ച ബോൾ" } },
  dsilver: { shape: "ball", color: "#c9ced6", task: "quiz", goal: 50, gapS: 10, name: { en: "Silver bauble", ml: "വെള്ളി ബോൾ" } },
  dgold: { shape: "ball", color: "#d6a443", model: "/models/ball-gold.glb", task: "quiz", goal: 50, gapS: 10, name: { en: "Gold bauble", ml: "സ്വർണ്ണ ബോൾ" } },
  dbell: { shape: "bell", color: "#d4a24a", model: "/models/bell.glb", size: 0.3, task: "quiz", goal: 50, gapS: 10, name: { en: "Bell", ml: "മണി" } },
  gingerbread: { shape: "ball", color: "#a8643a", model: "/models/gingerbread.glb", size: 0.32, task: "jigsaw", goal: 50, gapS: 10, name: { en: "Gingerbread man", ml: "ജിഞ്ചർബ്രെഡ് മാൻ" } },
  dribbon: { shape: "bow", color: "#9e2438", task: "jigsaw", goal: 50, gapS: 10, name: { en: "Ribbon", ml: "റിബൺ" } },
} as const satisfies Record<string, Item>;

export type ItemKind = keyof typeof TREE_ITEMS;
export const ITEM_KINDS = Object.keys(TREE_ITEMS) as ItemKind[];
export const isItemKind = (k: string): k is ItemKind => Object.hasOwn(TREE_ITEMS, k);
export const item = (k: ItemKind): Item => TREE_ITEMS[k];

export const PRAYERS_PER_HELP = 10;
export const QUIZ_QUESTIONS = 3;
export const MAX_DRAWN = 150; // newest items drawn on the tree; the counts stay true
export const MAX_BULBS = 162;

/** How much one help adds: 10 prayers, or 1 game. */
export const amountFor = (k: ItemKind) => (item(k).task === "prayer" ? PRAYERS_PER_HELP : 1);

/** Help is open 19 to 25 Dec, Kerala time. */
export const helpOpen = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => {
  const n = daysToChristmas(c, d);
  return n >= 0 && n <= 6;
};
/** The tree page and its links show from 19 Dec on, and stay after Christmas. */
export const treeVisible = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => daysToChristmas(c, d) <= 6;

export type ItemState = { progress: number; done: number };
export type DioceseTree = { name: string; items: Partial<Record<ItemKind, ItemState>>; placed: ItemKind[]; helpers: number };

/** One help, the same step as help_tree in SQL: add, and hang one item per goal reached (light strings are not hung). */
export function applyHelp(t: DioceseTree, k: ItemKind): { tree: DioceseTree; placed: boolean } {
  const { goal } = item(k);
  let { progress, done } = t.items[k] ?? { progress: 0, done: 0 };
  const placed = [...t.placed];
  progress += amountFor(k);
  let hung = false;
  while (progress >= goal) {
    progress -= goal;
    done++;
    hung = true;
    if (k !== "lights") placed.push(k);
  }
  return { tree: { ...t, items: { ...t.items, [k]: { progress, done } }, placed }, placed: hung };
}

// Spots: rings round each cone tier of lib/tree (same sizes as ANCHORS), top tier first. Layer 0 is the two rings of
// ANCHORS; each later layer adds two rings at heights between them, turned a little, so the tree keeps filling up.
const TIERS = [
  { y: 0.75, h: 1.7, r: 1.7 },
  { y: 1.6, h: 1.5, r: 1.35 },
  { y: 2.4, h: 1.3, r: 1.0 },
  { y: 3.1, h: 1.1, r: 0.66 },
]; // mirrors TIERS in lib/tree.ts (not imported: lib/tree imports this file)
const LAYER_F = [
  [0.4, 0.12],
  [0.55, 0.26],
  [0.33, 0.05],
  [0.48, 0.19],
];

function layer(L: number): V3[] {
  const out: V3[] = [];
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const t = TIERS[i];
    LAYER_F[L % LAYER_F.length].forEach((f, row) => {
      const y = t.y + t.h * f;
      const r = t.r * (1 - f) + 0.05;
      const n = Math.max(5, Math.round((2 * Math.PI * r) / 0.42));
      for (let j = 0; j < n; j++) {
        const ang = ((j + row * 0.5 + i * 0.3 + L * 0.37) / n) * Math.PI * 2;
        out.push([Math.sin(ang) * r, y, Math.cos(ang) * r]);
      }
    });
  }
  return out;
}

const spotCache: V3[] = [];
let layers = 0;
/** The first n hanging spots, in the order items fill them. A pure function of n, so a spot never moves. */
export function spots(n: number): V3[] {
  while (spotCache.length < n) spotCache.push(...layer(layers++));
  return spotCache.slice(0, n);
}

/** Shuffled 0..8 for the jigsaw, never already solved. */
export function jigsawOrder(seed: number): number[] {
  const next = rng(seed);
  const a = Array.from({ length: 9 }, (_, i) => i);
  do for (let i = 8; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  while (a.every((v, i) => v === i));
  return a;
}
