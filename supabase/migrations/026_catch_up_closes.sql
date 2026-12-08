-- 026: catch-up closes on 20 December (5 days before Christmas). From then on a child can only do today's day;
-- missed days lock. Mirrors CATCH_UP_CLOSES / isOpen (lib/game/unlock.ts). Same functions as 018 with one more check.
-- Run after 025_feast_xp_cap.sql, before 20 December.

create or replace function public.complete_mission(p_child uuid, p_day int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.advent_campaigns;
begin
  if not exists (
    select 1 from public.children where id = p_child and guardian_id = auth.uid()
  ) then
    raise exception 'not your child' using errcode = '42501';
  end if;

  if p_day is null or p_day not between 1 and 27 then
    raise exception 'bad day' using errcode = '22023';
  end if;

  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;

  -- The date is counted in the campaign's time zone, the same way the app counts it.
  -- Future days are locked; from 20 December (5 days before Christmas) missed days are too.
  if (now() at time zone c.tz)::date < c.start_date + (p_day - 1)
     or ((now() at time zone c.tz)::date >= c.christmas_date - 5
         and p_day < least((now() at time zone c.tz)::date - c.start_date + 1, 27)) then -- 27: Christmas stays open after
    raise exception 'day locked' using errcode = '22023';
  end if;

  -- The primary key makes a retried request harmless.
  insert into public.completions (child_id, campaign_id, day)
  values (p_child, c.id, p_day)
  on conflict do nothing;
end;
$$;
create or replace function public.complete_step(p_child uuid, p_day int, p_step text, p_church boolean default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.advent_campaigns;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  if p_day is null or p_day not between 1 and 27 or p_step is null or p_step not in ('read', 'mass', 'story') then
    raise exception 'bad step' using errcode = '22023';
  end if;
  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;
  -- Future days are locked; from 20 December (5 days before Christmas) missed days are too.
  if (now() at time zone c.tz)::date < c.start_date + (p_day - 1)
     or ((now() at time zone c.tz)::date >= c.christmas_date - 5
         and p_day < least((now() at time zone c.tz)::date - c.start_date + 1, 27)) then -- 27: Christmas stays open after
    raise exception 'day locked' using errcode = '22023';
  end if;
  insert into public.day_steps (child_id, campaign_id, day, step, xp)
  values (p_child, c.id, p_day, p_step,
          case p_step when 'read' then 10 when 'story' then 5 else case when p_church then 30 else 15 end end)
  on conflict do nothing;
end;
$$;
revoke execute on function public.complete_step(uuid, int, text, boolean) from public, anon;
grant execute on function public.complete_step(uuid, int, text, boolean) to authenticated;

create or replace function public.complete_prayer(p_child uuid, p_day int, p_reps int, p_big boolean, p_speech_seconds int default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c  public.advent_campaigns;
  pts int;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  if p_day is null or p_day not between 1 and 27 or p_reps is null or p_reps not between 0 and 30
     or p_speech_seconds not between 0 and 600 then
    raise exception 'bad prayer' using errcode = '22023';
  end if;
  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;
  -- Future days are locked; from 20 December (5 days before Christmas) missed days are too.
  if (now() at time zone c.tz)::date < c.start_date + (p_day - 1)
     or ((now() at time zone c.tz)::date >= c.christmas_date - 5
         and p_day < least((now() at time zone c.tz)::date - c.start_date + 1, 27)) then -- 27: Christmas stays open after
    raise exception 'day locked' using errcode = '22023';
  end if;
  pts := least(50, p_reps
    + case when p_big then 10 else 0 end
    + case when p_speech_seconds is null then 0 else 20 end);
  insert into public.day_steps (child_id, campaign_id, day, step, xp, speech_seconds)
  values (p_child, c.id, p_day, 'pray', pts, p_speech_seconds)
  on conflict (child_id, campaign_id, day, step) do update
    set xp = excluded.xp, speech_seconds = excluded.speech_seconds, done_at = now()
    where public.day_steps.speech_seconds is null and excluded.speech_seconds is not null;
end;
$$;
revoke execute on function public.complete_prayer(uuid, int, int, boolean, int) from public, anon;
grant execute on function public.complete_prayer(uuid, int, int, boolean, int) to authenticated;
