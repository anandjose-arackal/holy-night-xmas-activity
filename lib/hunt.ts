// Bible Treasure Hunt (വചനനിധി തേടി): pure rules shared by the server (app/api/hunt) and the screens.
// No imports, so plain Node tests cover them. The questions with their answers live in content/hunt.ts,
// which only the server reads.

export const CLUES = 5;
export const MAX_XP = 100;
export const CLUE_COST = 20;

/** XP a right answer pays with `revealed` clues open: 100, 80, 60, 40, 20. */
export const availableXp = (revealed: number) => Math.max(MAX_XP - (CLUES - 1) * CLUE_COST, MAX_XP - (revealed - 1) * CLUE_COST);

/** One player's play of one question, as stored. `picked` null: not answered yet. */
export type Play = { revealed: number; picked: number | null; xp: number | null };
export const freshPlay = (): Play => ({ revealed: 1, picked: null, xp: null });

/** Open the next clue. null when it cannot be opened (all open, or already answered): nothing changes. */
export function reveal(p: Play): Play | null {
  if (p.picked != null || p.revealed >= CLUES) return null;
  return { ...p, revealed: p.revealed + 1 };
}

/** Answer with option `pick` (0-3). null when already answered: the first answer stands and pays once. */
export function answer(p: Play, pick: number, correct: number): Play | null {
  if (p.picked != null || !Number.isInteger(pick) || pick < 0 || pick > 3) return null;
  return { ...p, picked: pick, xp: pick === correct ? availableXp(p.revealed) : 0 };
}

/** A question may be played once every question before it is answered: the journey goes in order. */
export const canPlay = (plays: (Play | undefined)[], q: number) => plays.slice(0, q).every((p) => p?.picked != null);

/** Questions open on campaign day `today` for a hunt starting on `day`: one more each day, at most `total`. */
export const openCount = (day: number, today: number, total: number) => Math.min(total, Math.max(0, today - day + 1));

/** day_steps.step for a question's XP (SQL 029), one row per question so it pays once. */
export const huntStep = (hunt: string, q: number) => `hunt:${hunt}:${q}`;

/** What the screens get for one question: only the clues opened, and the answer only once it is given. */
export type QuestionView = {
  q: number;
  text: { ml: string; en: string };
  options: { ml: string; en: string }[];
  clues: { ml: string; en: string }[];
  revealed: number;
  picked: number | null;
  xp: number | null;
  /** Set once answered. */
  correct?: number;
  ref?: string;
  explain?: { ml: string; en: string };
};

export type HuntView = {
  id: string;
  day: number;
  title: { ml: string; en: string };
  /** All the hunt's questions, opened or not. */
  total: number;
  /** Only the questions opened so far (one a day): later ones are not sent. */
  questions: QuestionView[];
};

/** Totals for the lobby and the end screen. */
export function huntTotals(h: HuntView) {
  const done = h.questions.filter((q) => q.picked != null);
  return {
    total: h.total,
    opened: h.questions.length,
    answered: done.length,
    right: done.filter((q) => q.picked === q.correct).length,
    xp: done.reduce((n, q) => n + (q.xp ?? 0), 0),
    max: h.total * MAX_XP,
    clues: done.reduce((n, q) => n + q.revealed, 0),
    perfect: done.filter((q) => q.picked === q.correct && q.revealed === 1).length,
  };
}
