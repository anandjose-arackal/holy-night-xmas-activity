// XP, streaks and the bonus shop. Mirrored in supabase/migrations/003_steps_xp_village.sql (child_xp, buy_bonus):
// change both together.

import { MASS_GIFTS, type BonusKey, type PieceKey, type StreakKey } from "../village/layout.ts"; // relative: the tests run in plain Node

export type Step = "read" | "mass" | "task" | "story";
export const STEPS: Step[] = ["read", "mass", "task", "story"];

/** XP for each step of a day. */
export const XP: Record<Step, number> = { read: 10, mass: 30, task: 20, story: 5 };
/** Mass prayed at home (Mass in church is XP.mass). Mass ticked before 013 has no stored XP and counts 10. */
export const MASS_HOME = 15;
/** Sharing a verse picture: XP per share and shares that pay per day. Mirrored in SQL 016. */
export const SHARE_XP = 20;
export const SHARES_A_DAY = 3;
/** Helping the diocese tree (10 prayers or 1 game): XP per help and helps that pay per day. Mirrored in SQL 030 help_tree. */
export const TREE_XP = 10;
export const TREE_HELPS_A_DAY = 5;
/** Bible reading relay: XP for the first 15 verses finished each day. Mirrored in SQL 031 relay_done. */
export const RELAY_XP = 500;

/** A run of tasks done on their own day reaching these lengths pays once each. */
export const STREAK_BONUS: [days: number, xp: number][] = [
  [3, 25],
  [7, 50],
  [14, 75],
  [21, 100],
];

export const PRICES: Record<BonusKey, number> = {
  snowman: 40,
  reindeer: 80,
  santa: 120,
  sheep: 60,
  lamb: 50,
  angel: 100,
  trumpetAngel: 100,
  candle: 30,
  firewood: 30,
  decor0: 30,
  decor1: 30,
  decor2: 30,
  decor3: 30,
  decor4: 30,
  decor5: 30,
  decor6: 30,
  decor7: 30,
  decor8: 30,
};

/** Everything a child has done this season. `onTimeDays` are task days done on their own date (catch-ups are not). */
export type Progress = {
  taskDays: number[];
  readDays: number[];
  massDays: number[];
  storyDays: number[];
  onTimeDays: number[];
  /** Mass days ticked on their own date: only these count towards the Mass gifts (catch-ups do not). */
  massOnTimeDays: number[];
  /** XP stored for each Mass day (30 church, 15 home); a day missing here is an old tick worth 10. */
  massXp: Record<number, number>;
  /** XP of each day's prayer set (Pray now), and the days it was voice-checked. */
  prayXp: Record<number, number>;
  prayVoiceDays: number[];
  /** XP from sharing verse pictures (20 a share, at most 3 a day). */
  shareXp: number;
  bonus: BonusKey[];
  /** Piece upgrades bought with XP: "up2:snowman", "up3:snowman". Stored with the bonus items (SQL 020). */
  upgrades: Upgrade[];
  /** XP from the daily gift chest, per campaign day (SQL 020 open_chest). */
  chestXp: Record<number, number>;
  /** XP from the St. Nicholas feast quiz (SQL 024 record_feast_quiz), 0 if not played. */
  feastXp: number;
  /** Bible Treasure Hunt XP per right answer, keyed by its day_steps step 'hunt:<hunt>:<q>' (SQL 029). */
  huntXp: Record<string, number>;
  /** XP from helping the diocese tree, per campaign day (SQL 030 help_tree). */
  treeXp: Record<number, number>;
  /** XP from the Bible reading relay, per campaign day (SQL 031 relay_done). */
  relayXp: Record<number, number>;
  /** The first day whose XP counts (lib/game/unlock.ts xpFromDay): 1 during the trial days, then 3. */
  xpFrom?: number;
};

export const emptyProgress = (): Progress => ({ taskDays: [], readDays: [], massDays: [], storyDays: [], onTimeDays: [], massOnTimeDays: [], massXp: {}, prayXp: {}, prayVoiceDays: [], shareXp: 0, bonus: [], upgrades: [], chestXp: {}, feastXp: 0, huntXp: {}, treeXp: {}, relayXp: {} });

/** Longest run of consecutive day numbers. */
export function longestRun(days: number[]) {
  const set = new Set(days);
  let best = 0;
  for (const d of set) {
    if (set.has(d - 1)) continue;
    let n = 1;
    while (set.has(d + n)) n++;
    best = Math.max(best, n);
  }
  return best;
}

/** The streak still alive: consecutive on-time days ending today, or yesterday if today is not done yet. */
export function currentStreak(onTimeDays: number[], today: number) {
  const set = new Set(onTimeDays);
  let d = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(d)) {
    n++;
    d--;
  }
  return n;
}

/** Where a child's earned XP comes from: `count` days (or shares) and the XP they paid. Sums to earned(). */
export function xpParts(p: Progress) {
  const from = p.xpFrom ?? 1;
  const n = (days: number[]) => [...new Set(days)].filter((d) => d >= from);
  const byDay = (m: Record<number, number>) => Object.entries(m).filter(([d]) => +d >= from);
  const run = longestRun(n(p.onTimeDays));
  const pray = byDay(p.prayXp);
  const chest = byDay(p.chestXp);
  const tree = byDay(p.treeXp);
  const relay = byDay(p.relayXp);
  return {
    read: { count: n(p.readDays).length, xp: n(p.readDays).length * XP.read },
    mass: { count: n(p.massDays).length, xp: n(p.massDays).reduce((sum, d) => sum + (p.massXp[d] ?? 10), 0) },
    task: { count: n(p.taskDays).length, xp: n(p.taskDays).length * XP.task },
    story: { count: n(p.storyDays).length, xp: n(p.storyDays).length * XP.story },
    pray: { count: pray.length, xp: pray.reduce((sum, [, x]) => sum + x, 0) },
    share: { count: p.shareXp / SHARE_XP, xp: p.shareXp }, // already counted from xpFrom by loadProgress
    chest: { count: chest.length, xp: chest.reduce((sum, [, x]) => sum + x, 0) },
    feast: { count: p.feastXp ? 1 : 0, xp: p.feastXp }, // played on 6 December, after xpFrom
    hunt: { count: Object.keys(p.huntXp).length, xp: Object.values(p.huntXp).reduce((sum, x) => sum + x, 0) }, // paid on day 3 or later
    tree: { count: tree.length, xp: tree.reduce((sum, [, x]) => sum + x, 0) },
    relay: { count: relay.length, xp: relay.reduce((sum, [, x]) => sum + x, 0) },
    streak: { count: run, xp: STREAK_BONUS.filter(([days]) => run >= days).reduce((sum, [, xp]) => sum + xp, 0) },
  };
}

export const earned = (p: Progress) => Object.values(xpParts(p)).reduce((sum, part) => sum + part.xp, 0);

/** Mass gifts earned: the longest run of days in a row with Mass ticked on its own day (pass massOnTimeDays). */
export const massGifts = (massDays: number[]): StreakKey[] => {
  const run = longestRun(massDays);
  return MASS_GIFTS.filter(([, n]) => run >= n).map(([k]) => k);
};

/** Upgrading any village piece: Lv 2 then Lv 3. Mirrored in SQL 020 bonus_price. */
export type Upgrade = `up${2 | 3}:${PieceKey}`;
export const UPGRADE_PRICE = { 2: 50, 3: 100 } as const;
export const MAX_LEVEL = 3;
export const pieceLevel = (upgrades: string[], k: PieceKey) => (upgrades.includes(`up3:${k}`) ? 3 : upgrades.includes(`up2:${k}`) ? 2 : 1);
/** The next upgrade of a piece, or null at the top level. */
export const nextUpgrade = (upgrades: string[], k: PieceKey): { item: Upgrade; level: 2 | 3; price: number } | null => {
  const lv = pieceLevel(upgrades, k);
  if (lv >= MAX_LEVEL) return null;
  const level = (lv + 1) as 2 | 3;
  return { item: `up${level}:${k}`, level, price: UPGRADE_PRICE[level] };
};

export const spent = (bonus: BonusKey[], upgrades: Upgrade[] = []) =>
  [...new Set(bonus)].reduce((sum, k) => sum + PRICES[k], 0) +
  [...new Set(upgrades)].reduce((sum, u) => sum + UPGRADE_PRICE[u[2] === "3" ? 3 : 2], 0);
export const balance = (p: Progress) => earned(p) - spent(p.bonus, p.upgrades);
export const canBuy = (p: Progress, k: BonusKey) => !p.bonus.includes(k) && balance(p) >= PRICES[k];
export const canUpgrade = (p: Progress, k: PieceKey) => {
  const n = nextUpgrade(p.upgrades, k);
  return !!n && balance(p) >= n.price;
};

/** Village level from all XP earned this season (spending does not lower it), like a town hall. */
export const LEVELS = [0, 60, 150, 280, 450, 650, 900, 1200, 1550, 2000];
export function villageLevel(xp: number) {
  const level = LEVELS.filter((n) => xp >= n).length; // 1..10
  const from = LEVELS[level - 1];
  const to = LEVELS[level] ?? null; // null at the top level
  return { level, from, to, progress: to == null ? 1 : (xp - from) / (to - from) };
}
