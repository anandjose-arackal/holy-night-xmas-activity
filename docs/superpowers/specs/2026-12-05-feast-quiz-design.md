# St. Nicholas feast quiz (6 December 2026)

## Intent
A one-day feast special for St. Nicholas: the feast banner celebrates the day and links to a short Christmas quiz that
earns XP. Not a recurring puzzle system.

## Goals
- Feast banner on 12-06 (Kerala date) with a "Feast special Xmas quiz" button.
- 6 simple Christmas MCQs, 3 options each, one at a time, English and Malayalam.
- Streak scoring: consecutive correct answers pay 10, 20, 30, 40, 50, 60. A wrong answer pays 0 and the next correct
  one starts again at 10. Full streak = 210 XP.
- XP saved once per child, counted in the village balance, the leaderboard and "How points work".

## Non-goals
Daily puzzles, timers, tie-breaks, new art (the banner works without a picture; `img` can be added later).

## Approaches
1. Client sends the score; server pays once, only on 12-06, only 0-210 in steps of 10. **Picked**: smallest, ships today;
   a faked 210 equals the honest maximum.
2. Client sends answers; server scores them with its own key. Cheat-proof but the key lives in TS and SQL.

## Design
- `supabase/migrations/024_feast_quiz.sql`: add `'feast'` to `day_steps_step_check`; `record_feast_quiz(p_child, p_xp)`
  checks the guardian, the active campaign, the Kerala date 12-06, `p_xp` in 0..210 and `% 10 = 0`; inserts one
  `day_steps` row (step `feast`, campaign day) `on conflict do nothing`; returns the XP paid (0 if already counted).
- `content/feastQuiz.ts`: the 6 questions, answer index, and `streakXp(answers)` scoring with a test.
- `lib/data.ts`: `recordFeastQuiz` (Supabase or local mode); `loadProgress` fills `feastXp`.
- `lib/game/xp.ts`: `Progress.feastXp`, a `feast` part in `xpParts`, so `earned` and the shop match the server.
- `app/feast/page.tsx`: the quiz, using `useChild`; outside 12-06 it says the quiz was for the feast day.
- `FeastBanner`: 12-06 entry, optional picture, link button to `/feast`.
- Points card (`app/children/page.tsx`): a feast quiz row. Admin points page already shows unknown steps as "Other".

## Left to the builder
Exact layout and wording, following the house styles (`parch`, `redBtn`, confetti).
