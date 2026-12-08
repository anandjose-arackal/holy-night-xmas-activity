-- Tree shop: a child earns shop bauble kinds by doing a task (at most 5 a day, from 18 Dec Kerala time).
-- The saved tree may hold each shop kind only up to the number earned.
-- Shop keys mirror SHOP_ITEMS in lib/treeShop.ts. Change both together.

create table public.tree_earned (
  id          bigint generated always as identity primary key,
  child_id    uuid not null references public.children(id) on delete cascade,
  campaign_id smallint not null,
  kind        text not null,
  earned_on   date not null,
  created_at  timestamptz not null default now()
);
create index tree_earned_child_day on public.tree_earned (child_id, campaign_id, earned_on);
alter table public.tree_earned enable row level security;

-- Read only. Rows are written by earn_tree_item().
create policy tree_earned_read on public.tree_earned
  for select to authenticated
  using (exists (
    select 1 from public.children c
    where c.id = child_id and c.guardian_id = (select auth.uid())
  ));

create or replace function public.earn_tree_item(p_child uuid, p_kind text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  c     public.advent_campaigns%rowtype;
  today date;
  n     int;
begin
  if not exists (
    select 1 from public.children where id = p_child and guardian_id = auth.uid()
  ) then
    raise exception 'not your child' using errcode = '42501';
  end if;

  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;

  -- Mirrors SHOP_ITEMS in lib/treeShop.ts.
  if p_kind is null or p_kind not in ('silverball', 'pinkball', 'purpleball', 'copperball', 'tealball') then
    raise exception 'unknown item' using errcode = '22023';
  end if;

  -- One call at a time per child, so the daily count cannot be raced.
  perform pg_advisory_xact_lock(hashtext(p_child::text));

  today := (now() at time zone c.tz)::date;
  if today < c.christmas_date - 7 then
    raise exception 'shop closed' using errcode = '22023';
  end if;

  select count(*) into n from public.tree_earned
  where child_id = p_child and campaign_id = c.id and earned_on = today;
  if n >= 5 then
    raise exception 'daily limit' using errcode = '22023';
  end if;

  insert into public.tree_earned (child_id, campaign_id, kind, earned_on)
  values (p_child, c.id, p_kind, today);
  return n + 1;
end;
$$;

revoke execute on function public.earn_tree_item(uuid, text) from public, anon;
grant execute on function public.earn_tree_item(uuid, text) to authenticated;

-- save_tree from 018_27_days.sql, plus shop kinds: no day needed, but never more than earned.
create or replace function public.save_tree(p_child uuid, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  camp  smallint;
  done  int[];
  item  jsonb;
  need  int;
  a     int;
  seen  int[] := '{}';
  clean jsonb := '[]';
  shop  text[] := array['silverball', 'pinkball', 'purpleball', 'copperball', 'tealball']; -- mirrors SHOP_ITEMS
  k     text;
begin
  if not exists (
    select 1 from public.children where id = p_child and guardian_id = auth.uid()
  ) then
    raise exception 'not your child' using errcode = '42501';
  end if;

  select id into camp from public.advent_campaigns where active;
  if camp is null then
    raise exception 'no active campaign' using errcode = '22023';
  end if;
  select coalesce(array_agg(day::int), '{}') into done
  from public.day_steps where child_id = p_child and campaign_id = camp and step = 'read';

  if jsonb_typeof(p_data -> 'items') is distinct from 'array'
     or jsonb_array_length(p_data -> 'items') > 80
     or jsonb_typeof(p_data -> 'lights') is distinct from 'boolean' then
    raise exception 'bad tree' using errcode = '22023';
  end if;

  need := case p_data ->> 'color' when 'champagne' then 2 when 'multi' then 7 when 'candle' then 14 end;
  if need is null or ((p_data -> 'lights')::boolean and not (2 = any (done) and need = any (done))) then
    raise exception 'lights locked' using errcode = '22023';
  end if;

  for item in select * from jsonb_array_elements(p_data -> 'items') loop
    need := case item ->> 'k'
      when 'red' then 3 when 'gold' then 4 when 'ribbon' then 5 when 'bell' then 6
      when 'green' then 8 when 'white' then 9 when 'star' then 11 when 'blue' then 12
      when 'snowflake' then 13 when 'shepherd' then 15 when 'wood' then 16 when 'silverstar' then 17
      when 'rubyball' then 18 when 'sheep' then 19 when 'silverbell' then 20 when 'angel' then 21
      when 'blueribbon' then 22 when 'goldribbon' then 23 when 'goldstar' then 24 when 'dove' then 25
    end;
    if need is null and (item ->> 'k') = any (shop) then
      null; -- shop kind: no day needed, the earned count is checked after the loop
    elsif need is null or not need = any (done) then
      raise exception 'ornament locked' using errcode = '22023';
    end if;
    if jsonb_typeof(item -> 'a') is distinct from 'number' or (item ->> 'a') !~ '^\d{1,3}$' then
      raise exception 'bad branch' using errcode = '22023';
    end if;
    a := (item ->> 'a')::int;
    if a >= 200 or a = any (seen) then
      raise exception 'bad branch' using errcode = '22023';
    end if;
    seen := seen || a;
    clean := clean || jsonb_build_object('k', item ->> 'k', 'a', a);
  end loop;

  -- Serialise with earn_tree_item, then check each shop kind against what was earned.
  perform pg_advisory_xact_lock(hashtext(p_child::text));
  foreach k in array shop loop
    if (select count(*) from jsonb_array_elements(clean) e where e ->> 'k' = k)
       > (select count(*) from public.tree_earned
          where child_id = p_child and campaign_id = camp and kind = k) then
      raise exception 'not earned' using errcode = '22023';
    end if;
  end loop;

  insert into public.tree_decorations (child_id, campaign_id, data)
  values (p_child, camp, jsonb_build_object('v', 1, 'items', clean, 'lights', p_data -> 'lights', 'color', p_data ->> 'color'))
  on conflict (child_id, campaign_id) do update set data = excluded.data, updated_at = now();
end;
$$;

revoke execute on function public.save_tree(uuid, jsonb) from public, anon;
grant execute on function public.save_tree(uuid, jsonb) to authenticated;
