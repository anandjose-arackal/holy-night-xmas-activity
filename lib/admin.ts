/** Admin panel helpers. Pure, so the scoring can be tested without a database. */

/** Allowed admin logins from ADMIN_EMAILS (comma-separated). A phone admin is listed by number or by its hidden email. */
export function adminList(env: string | undefined): Set<string> {
  return new Set(
    (env ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .map((s) => (s.includes("@") ? s : `${s.replace(/\D/g, "").replace(/^0?(\d{10})$/, "91$1")}@ourcml.com`)),
  );
}

/**
 * A child's XP, the same sum as the leaderboard() function in 017_diocese_leaderboard.sql:
 * 20 per task, each step's XP (or 10, story 5), and streak bonuses for the longest run of on-time tasks.
 */
export function score(tasks: { day: number; onTime: boolean }[], steps: { step: string; xp: number | null }[]): number {
  const stepXp = steps.reduce((n, s) => n + (s.xp ?? (s.step === "story" ? 5 : 10)), 0);
  const onTime = tasks.filter((t) => t.onTime).map((t) => t.day).sort((a, b) => a - b);
  let run = 0;
  for (let i = 0, n = 0; i < onTime.length; i++) {
    n = i > 0 && onTime[i] === onTime[i - 1] + 1 ? n + 1 : 1;
    run = Math.max(run, n);
  }
  const bonus = (run >= 3 ? 25 : 0) + (run >= 7 ? 50 : 0) + (run >= 14 ? 75 : 0) + (run >= 21 ? 100 : 0);
  return 20 * tasks.length + stepXp + bonus;
}
