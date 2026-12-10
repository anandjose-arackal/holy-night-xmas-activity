-- 027: one shared Christmas tree per diocese (diocese = the child's parish -> meghala -> diocese, as in 017).
-- Children add prayers (10 at a time, voice-checked on the phone) and games (1 at a time) to shared goals; every goal
-- reached hangs one item, in order. No daily limit and no tree-full limit: only a speed check per child and item.
-- Help is open 19 to 25 Dec, Kerala time. Item keys, goals and gaps mirror TREE_ITEMS in lib/dioceseTree.ts. Change both together.
-- Replaces the never-applied 027_tree_shop.sql. Run after 026_catch_up_closes.sql.

create table public.tree_help (
  id          bigint generated always as identity primary key,
  child_id    uuid not null references public.children(id) on delete cascade,
  diocese_id  uuid not null,
  campaign_id smallint not null,
  kind        text not null,
  amount      int not null,
  created_at  timestamptz not null default now()
);
create index tree_help_child_kind on public.tree_help (child_id, kind, created_at desc);
create index tree_help_diocese on public.tree_help (diocese_id, campaign_id);

-- Progress toward the next item, and how many are finished, per diocese and item.
create table public.diocese_items (
  diocese_id  uuid not null,
  campaign_id smallint not null,
  kind        text not null,
  progress    int not null default 0,
  done        int not null default 0,
  primary key (diocese_id, campaign_id, kind)
);

-- Finished items in the order they were finished; seq is the spot (lib/dioceseTree spots()).
create table public.diocese_placed (
  diocese_id  uuid not null,
  campaign_id smallint not null,
  seq         int not null,
  kind        text not null,
  placed_at   timestamptz not null default now(),
  primary key (diocese_id, campaign_id, seq)
);

-- No policies: clients read and write only through the functions below (so no child's rows are listed by others).
alter table public.tree_help enable row level security;
alter table public.diocese_items enable row level security;
alter table public.diocese_placed enable row level security;

create or replace function public.child_diocese(p_child uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.diocese_id
  from public.children ch
  join public.shakhas s on s.id = ch.parish_id
  join public.meghalas m on m.id = s.meghala_id
  where ch.id = p_child;
$$;
revoke execute on function public.child_diocese(uuid) from public, anon, authenticated;

create or replace function public.help_tree(p_child uuid, p_kind text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  c       public.advent_campaigns%rowtype;
  today   date;
  dio     uuid;
  v_goal   int;
  v_amount int;
  v_gap    int;
  prog    int;
  fin     int;
  nseq    int;
  hung    boolean := false;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;

  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;

  -- goal, amount, gap (seconds). Mirrors TREE_ITEMS in lib/dioceseTree.ts.
  select v.goal, v.amount, v.gap into v_goal, v_amount, v_gap
  from (values
    ('dstar', 100, 10, 19), ('lights', 500, 10, 19), ('dangel', 200, 10, 12), ('deer', 200, 10, 12),
    ('santa', 150, 10, 19), ('dflake', 100, 10, 12),
    ('dred', 50, 1, 10), ('dgreen', 50, 1, 10), ('dsilver', 50, 1, 10), ('dgold', 50, 1, 10),
    ('dbell', 50, 1, 10), ('gingerbread', 50, 1, 10), ('dribbon', 50, 1, 10)
  ) as v(kind, goal, amount, gap)
  where v.kind = p_kind;
  if v_goal is null then
    raise exception 'unknown item' using errcode = '22023';
  end if;

  today := (now() at time zone c.tz)::date;
  if today < c.christmas_date - 6 or today > c.christmas_date then -- 19 to 25 Dec
    raise exception 'closed' using errcode = '22023';
  end if;

  dio := public.child_diocese(p_child);
  if dio is null then
    raise exception 'no diocese' using errcode = '22023';
  end if;

  -- One help at a time per diocese: two children finishing the same goal hang exactly one item each turn.
  perform pg_advisory_xact_lock(hashtext('diocese_tree:' || dio::text));

  if exists (
    select 1 from public.tree_help
    where child_id = p_child and kind = p_kind and created_at > now() - make_interval(secs => v_gap)
  ) then
    raise exception 'too fast' using errcode = '22023';
  end if;

  insert into public.tree_help (child_id, diocese_id, campaign_id, kind, amount)
  values (p_child, dio, c.id, p_kind, v_amount);

  insert into public.diocese_items as d (diocese_id, campaign_id, kind, progress)
  values (dio, c.id, p_kind, v_amount)
  on conflict (diocese_id, campaign_id, kind) do update set progress = d.progress + excluded.progress
  returning d.progress, d.done into prog, fin;

  while prog >= v_goal loop
    prog := prog - v_goal;
    fin := fin + 1;
    hung := true;
    if p_kind <> 'lights' then -- light strings light the tree instead of hanging on a spot
      select coalesce(max(seq), -1) + 1 into nseq from public.diocese_placed where diocese_id = dio and campaign_id = c.id;
      insert into public.diocese_placed (diocese_id, campaign_id, seq, kind) values (dio, c.id, nseq, p_kind);
    end if;
  end loop;
  update public.diocese_items set progress = prog, done = fin
  where diocese_id = dio and campaign_id = c.id and kind = p_kind;

  return json_build_object('progress', prog, 'done', fin, 'placed', hung);
end;
$$;
grant execute on function public.help_tree(uuid, text) to authenticated;

-- The child's diocese tree: name, progress per item, placed items in spot order, and how many children helped.
-- {"name": null} when the child has no parish yet.
create or replace function public.diocese_tree(p_child uuid)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c   public.advent_campaigns%rowtype;
  dio uuid;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  select * into c from public.advent_campaigns where active;
  dio := public.child_diocese(p_child);
  if dio is null or c.id is null then
    return json_build_object('name', null);
  end if;
  return json_build_object(
    'name', (select name from public.dioceses where id = dio),
    'items', coalesce((
      select json_agg(json_build_object('kind', kind, 'progress', progress, 'done', done))
      from public.diocese_items where diocese_id = dio and campaign_id = c.id
    ), '[]'::json),
    'placed', coalesce((
      select json_agg(kind order by seq) from public.diocese_placed where diocese_id = dio and campaign_id = c.id
    ), '[]'::json),
    'helpers', (select count(distinct child_id) from public.tree_help where diocese_id = dio and campaign_id = c.id)
  );
end;
$$;
grant execute on function public.diocese_tree(uuid) to authenticated;
