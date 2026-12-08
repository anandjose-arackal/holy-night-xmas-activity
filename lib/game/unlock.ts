export const DAYS = 27; // 29 Nov to Christmas Day

/**
 * 29–30 Nov are trial days: everything works and earns XP while they last, but on 1 December (day 3) XP starts
 * again from 0 for everyone, and the shop opens. From then on 1 December is shown as "Day 1" of 25.
 * Mirrored in supabase/migrations/019_trial_days.sql.
 */
export const TRIAL_DAYS = 2;
export const REAL_DAYS = DAYS - TRIAL_DAYS; // 25: 1 December to Christmas Day
export const isTrial = (day: number) => day >= 1 && day <= TRIAL_DAYS;
/** The number shown for a day: trial days are T1–T2, then 1 December is Day 1. */
export const shownDay = (day: number) => (isTrial(day) ? `T${day}` : day - TRIAL_DAYS);
/** "Day T2", "Day 1": the name of a day as children see it, from i18n's `day`. */
export const dayLabel = (day: number, t: { day: string }) => `${t.day} ${shownDay(day)}`;
/** The first day whose XP counts. Trial-day XP was kept on 1 December (the live child_xp counts every day), so always day 1. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept so callers need no change if a cutoff comes back
export const xpFromDay = (today: number) => 1;

/** One Advent season. The database row in advent_campaigns is authoritative; this is the demo-mode copy. */
export type Campaign = {
  id?: number;
  start: string; // YYYY-MM-DD: day 1 opens
  christmas: string; // YYYY-MM-DD: the finale; the day before is Christmas Eve
  tz: string; // IANA time zone the dates are counted in
};

export const DEFAULT_CAMPAIGN: Campaign = { start: "2026-11-29", christmas: "2026-12-25", tz: "Asia/Kolkata" };

/** NEXT_PUBLIC_FAKE_DATE=2026-12-08 lets you preview a day during development. Ignored in a production build. */
export function now(): Date {
  const fake = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_FAKE_DATE;
  return fake ? new Date(`${fake}T12:00:00Z`) : new Date();
}

/** The calendar date (YYYY-MM-DD) in the campaign's time zone. */
export const localDate = (d: Date, tz: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

const dayNumber = (ymd: string) => Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10)) / 864e5;
const elapsed = (c: Campaign, d: Date, from: string) => dayNumber(localDate(d, c.tz)) - dayNumber(from);

/** 0 before day 1, then 1..25; stays 25 afterwards. */
export const todayDay = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) =>
  Math.max(0, Math.min(elapsed(c, d, c.start) + 1, DAYS));

/** Catch-up closes this many days before Christmas (20 December): from then on only today's day is open. Mirrored in SQL 026. */
export const CATCH_UP_CLOSES = 5;
export const catchUpOpen = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => elapsed(c, d, c.christmas) < -CATCH_UP_CLOSES;

/** Past days stay open so children can catch up, until catch-up closes; future days are locked. */
export const isOpen = (day: number, c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => {
  const today = todayDay(c, d);
  return day >= 1 && day <= today && (day === today || catchUpOpen(c, d));
};

/** A past day that can no longer be done because catch-up has closed. */
export const isMissed = (day: number, c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => day >= 1 && day < todayDay(c, d) && !isOpen(day, c, d);

/** The date (YYYY-MM-DD) a progression day opens. */
export const openDate = (day: number, c: Campaign = DEFAULT_CAMPAIGN) =>
  new Date((dayNumber(c.start) + day - 1) * 864e5).toISOString().slice(0, 10);

export const isChristmasEve = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => elapsed(c, d, c.christmas) >= -1;

/** The Holy Family is complete on Christmas for everyone, whatever they completed. */
export const isChristmas = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => elapsed(c, d, c.christmas) >= 0;

/** Whole days left until Christmas in the campaign's time zone: 0 on Christmas Day, negative after. */
export const daysToChristmas = (c: Campaign = DEFAULT_CAMPAIGN, d: Date = now()) => 0 - elapsed(c, d, c.christmas); // 0 -, not unary -, so Christmas Day is 0, not -0

export const hearts = (completedDays: number[]) => completedDays.length * 10;
