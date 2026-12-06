-- 024: the St. Nicholas feast quiz (6 December). Six questions; a run of right answers pays 10, 20, 30 ... 60, a wrong
-- answer pays 0 and the next right one starts again at 10, so a child earns 0 to 210 XP.
-- The client sends its score; this pays it once per child, only on 12-06 in the campaign's time zone, and only a
-- score the quiz can give (0-210, a multiple of 10). Stored as a day_steps row 'feast' with its xp, so child_xp and the
-- leaderboard (013) count it as is. Mirrors recordFeastQuiz in lib/data.ts. Run after 023_admin_totals.sql.

alter table public.day_steps
  drop constraint day_steps_step_check,
  add constraint day_steps_step_check check (step in ('read', 'mass', 'story', 'pray', 'share1', 'share2', 'share3', 'chest', 'feast'));

-- Returns the XP paid: p_xp, or 0 when the quiz was already counted or it is not the feast day.
create function public.record_feast_quiz(p_child uuid, p_xp int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  c     public.advent_campaigns;
  today date;
  rows  int;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  if p_xp is null or p_xp not between 0 and 210 or p_xp % 10 <> 0 then
    raise exception 'bad score' using errcode = '22023';
  end if;
  select * into c from public.advent_campaigns where active;
  if not found then
    return 0;
  end if;
  today := (now() at time zone c.tz)::date;
  if to_char(today, 'MM-DD') <> '12-06' then
    return 0;
  end if;
  insert into public.day_steps (child_id, campaign_id, day, step, xp)
  values (p_child, c.id, today - c.start_date + 1, 'feast', p_xp)
  on conflict do nothing; -- played already (or two taps at once): pays nothing
  get diagnostics rows = row_count;
  return p_xp * rows;
end;
$$;
revoke execute on function public.record_feast_quiz(uuid, int) from public, anon;
grant execute on function public.record_feast_quiz(uuid, int) to authenticated;
