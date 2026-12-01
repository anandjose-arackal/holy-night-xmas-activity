-- Live DB is missing xp_from_day (019 never ran), so buy_bonus and open_chest (020) fail.
-- Adds only that function: shop and chest open from 1 December. child_xp and leaderboard are left alone,
-- so trial-day XP keeps counting.
create or replace function public.xp_from_day(c public.advent_campaigns)
returns int
language sql
stable
set search_path = ''
as $$
  select case when (now() at time zone c.tz)::date - c.start_date + 1 > 2 then 3 else 1 end;
$$;
revoke execute on function public.xp_from_day(public.advent_campaigns) from public, anon, authenticated;
