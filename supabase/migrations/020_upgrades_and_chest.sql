-- 020: piece upgrades and the daily gift chest. Mirrors UPGRADE_PRICE / nextUpgrade in lib/game/xp.ts and
-- upgradePiece / openChest in lib/data.ts. Run after 019_trial_days.sql.
--
-- Upgrades are bonus_unlocks rows named 'up2:<piece>' (50 XP) and 'up3:<piece>' (100 XP), so buy_bonus spends XP
-- for them exactly as for bonus items. Level 3 needs level 2 first.
-- The chest is a day_steps row 'chest' with its XP, so child_xp and the leaderboard count it as is.

create or replace function public.bonus_price(p_item text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case
    when p_item = 'snowman' then 40
    when p_item = 'reindeer' then 80
    when p_item = 'santa' then 120
    when p_item = 'sheep' then 60
    when p_item = 'lamb' then 50
    when p_item = 'angel' then 100
    when p_item = 'trumpetAngel' then 100
    when p_item = 'candle' then 30
    when p_item = 'firewood' then 30
    when p_item ~ '^decor[0-8]$' then 30
    when p_item ~ '^up[23]:(tree|olive|wreath|fire|bell|lilies|jar|lantern|hay|manger|donkey|ox|shepherd1|shepherd2|camel|melchior|caspar|balthazar|gold|frankincense|myrrh|star|joseph|mary|baby|santa|reindeer|snowman|sheep|flockSheep|flockLamb|lamb|firewood|angel|trumpetAngel|candle|snowflake|candy|gingerbread|socks|gift|decor[0-8])$'
      then case when p_item like 'up2:%' then 50 else 100 end
  end
$$;

-- Same as 019, plus: level 3 of a piece only after its level 2.
create or replace function public.buy_bonus(p_child uuid, p_item text)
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
  if public.bonus_price(p_item) is null then
    raise exception 'unknown item' using errcode = '22023';
  end if;
  select * into c from public.advent_campaigns where active;
  if c.id is null then
    raise exception 'no active campaign' using errcode = '22023';
  end if;
  if public.xp_from_day(c) = 1 then
    raise exception 'shop opens on 1 December' using errcode = '22023';
  end if;
  -- One purchase at a time per child, so two taps cannot both spend the same XP.
  perform 1 from public.children where id = p_child for update;
  if exists (select 1 from public.bonus_unlocks where child_id = p_child and campaign_id = c.id and item = p_item) then
    return;
  end if;
  if p_item like 'up3:%' and not exists (
    select 1 from public.bonus_unlocks where child_id = p_child and campaign_id = c.id and item = 'up2:' || substr(p_item, 5)
  ) then
    raise exception 'level 2 first' using errcode = '22023';
  end if;
  if public.child_xp(p_child, c.id)
     - coalesce((select sum(public.bonus_price(item)) from public.bonus_unlocks where child_id = p_child and campaign_id = c.id), 0)
     < public.bonus_price(p_item) then
    raise exception 'not enough XP' using errcode = '22023';
  end if;
  insert into public.bonus_unlocks (child_id, campaign_id, item) values (p_child, c.id, p_item);
end;
$$;
revoke execute on function public.buy_bonus(uuid, text) from public, anon;
grant execute on function public.buy_bonus(uuid, text) to authenticated;

alter table public.day_steps
  drop constraint day_steps_step_check,
  add constraint day_steps_step_check check (step in ('read', 'mass', 'story', 'pray', 'share1', 'share2', 'share3', 'chest'));

-- Opens today's chest once: returns its XP (5-25, picked here so the client cannot choose), or 0 when it was
-- already opened today, during the trial days, or outside the season.
create function public.open_chest(p_child uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  c    public.advent_campaigns;
  d    int;
  xp   int := (array[5, 10, 10, 15, 15, 20, 25])[1 + floor(random() * 7)::int];
  rows int;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  select * into c from public.advent_campaigns where active;
  if not found then
    return 0;
  end if;
  d := (now() at time zone c.tz)::date - c.start_date + 1;
  if d < public.xp_from_day(c) or d not between 3 and 27 then
    return 0;
  end if;
  insert into public.day_steps (child_id, campaign_id, day, step, xp)
  values (p_child, c.id, d, 'chest', xp)
  on conflict do nothing; -- opened already (or two taps at once): pays nothing
  get diagnostics rows = row_count;
  return xp * rows;
end;
$$;
revoke execute on function public.open_chest(uuid) from public, anon;
grant execute on function public.open_chest(uuid) to authenticated;
