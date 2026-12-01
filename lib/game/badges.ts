// Achievement badges, worked out from the child's progress (nothing is stored). Each has a goal and a count,
// so the treasure screen can show a bar towards it. Badge names stay in English in both languages; Malayalam descriptions are DRAFT, pending review.

import type { Lang } from "../../content/missions.ts"; // relative: the tests run in plain Node
import { REWARDS, type WorldKey } from "../village/layout.ts";
import { SHARE_XP, earned, longestRun, villageLevel, type Progress } from "./xp.ts";

type Name = Record<Lang, string>;
export type Badge = { key: string; icon: string; goal: number; name: string; desc: Name; count: (p: Progress) => number };

const uniq = (days: number[]) => new Set(days).size;
const dayOf = (k: WorldKey) => REWARDS.find((r) => r.world === k)!.day;
const treasures = (p: Progress, keys: WorldKey[]) => keys.filter((k) => p.taskDays.includes(dayOf(k))).length;

export const BADGES: Badge[] = [
  { key: "first", icon: "🌟", goal: 1, name: "First Step", desc: { en: "Finish a day's task", ml: "ഒരു ദിവസത്തെ ദൗത്യം പൂർത്തിയാക്കുക" }, count: (p) => uniq(p.taskDays) },
  { key: "reader", icon: "📖", goal: 7, name: "Bible Reader", desc: { en: "Read the Word on 7 days", ml: "7 ദിവസം വചനം വായിക്കുക" }, count: (p) => uniq(p.readDays) },
  { key: "scholar", icon: "📚", goal: 20, name: "Word Keeper", desc: { en: "Read the Word on 20 days", ml: "20 ദിവസം വചനം വായിക്കുക" }, count: (p) => uniq(p.readDays) },
  { key: "mass", icon: "⛪", goal: 7, name: "Faithful Friend", desc: { en: "Join Mass on 7 days", ml: "7 ദിവസം കുർബാനയിൽ പങ്കെടുക്കുക" }, count: (p) => uniq(p.massDays) },
  { key: "pray", icon: "🙏", goal: 7, name: "Prayer Warrior", desc: { en: "Pray on 7 days", ml: "7 ദിവസം പ്രാർത്ഥിക്കുക" }, count: (p) => Object.keys(p.prayXp).length },
  { key: "voice", icon: "🎤", goal: 3, name: "Loud and Clear", desc: { en: "Pray aloud on 3 days", ml: "3 ദിവസം ഉറക്കെ പ്രാർത്ഥിക്കുക" }, count: (p) => uniq(p.prayVoiceDays) },
  { key: "streak", icon: "🔥", goal: 7, name: "On Fire", desc: { en: "Do 7 days in a row", ml: "തുടർച്ചയായി 7 ദിവസം" }, count: (p) => longestRun(p.onTimeDays) },
  { key: "share", icon: "💌", goal: 10, name: "Good News Sharer", desc: { en: "Share 10 verse pictures", ml: "10 വചന ചിത്രങ്ങൾ പങ്കുവെക്കുക" }, count: (p) => Math.floor(p.shareXp / SHARE_XP) },
  { key: "shepherds", icon: "🐑", goal: 2, name: "Shepherds' Friend", desc: { en: "Find both shepherds", ml: "രണ്ട് ഇടയന്മാരെയും കണ്ടെത്തുക" }, count: (p) => treasures(p, ["shepherd1", "shepherd2"]) },
  { key: "kings", icon: "👑", goal: 3, name: "Three Kings", desc: { en: "Welcome all three wise men", ml: "മൂന്ന് ജ്ഞാനികളെയും സ്വാഗതം ചെയ്യുക" }, count: (p) => treasures(p, ["melchior", "caspar", "balthazar"]) },
  { key: "shopper", icon: "🛍️", goal: 3, name: "Village Builder", desc: { en: "Get 3 bonus treasures", ml: "3 ബോണസ് നിധികൾ നേടുക" }, count: (p) => new Set(p.bonus).size },
  { key: "upgrade", icon: "⭐", goal: 1, name: "Shining Star", desc: { en: "Upgrade a piece to level 3", ml: "ഒരു നിധി ലെവൽ 3 ആക്കുക" }, count: (p) => p.upgrades.filter((u) => u.startsWith("up3:")).length },
  { key: "chest", icon: "🎁", goal: 7, name: "Gift Collector", desc: { en: "Open the daily gift 7 times", ml: "7 തവണ ദിവസ സമ്മാനം തുറക്കുക" }, count: (p) => Object.keys(p.chestXp).length },
  { key: "town", icon: "🏰", goal: 5, name: "Little Bethlehem", desc: { en: "Reach village level 5", ml: "ഗ്രാമ ലെവൽ 5 എത്തുക" }, count: (p) => villageLevel(earned(p)).level },
];

/** Each badge with its count (capped at the goal) and whether it is won. */
export const badgeStatus = (p: Progress) =>
  BADGES.map((b) => {
    const n = Math.min(b.count(p), b.goal);
    return { badge: b, n, won: n >= b.goal };
  });

export const wonBadges = (p: Progress) => badgeStatus(p).filter((s) => s.won).map((s) => s.badge.key);
