-- 025: day_steps.xp was capped at 50 (013), but the feast quiz (024) pays up to 210 in one row, so a score above 50
-- failed with day_steps_xp_check. Raise the cap to 210. Run after 024_feast_quiz.sql.

alter table public.day_steps
  drop constraint day_steps_xp_check,
  add constraint day_steps_xp_check check (xp between 0 and 210);
