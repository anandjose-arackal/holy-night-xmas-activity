-- 030: helping the diocese tree pays XP: 10 a help (10 prayers or 1 game), the first 5 helps a day.
-- Stored as a day_steps row 'tree', so child_xp and the leaderboard count it with no change.
-- help_tree is 027's function plus the XP at its end. Run after 029_treasure_hunt.sql.

alter table public.day_steps
  drop constraint day_steps_step_check,
  add constraint day_steps_step_check check (
    step in ('read', 'mass', 'story', 'pray', 'share1', 'share2', 'share3', 'chest', 'feast', 'tree')
    or step ~ '^hunt:[a-z0-9-]+:[0-9]+$'
  );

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
  paid    int;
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

  -- XP: TREE_XP and TREE_HELPS_A_DAY in lib/game/xp.ts. One row a day, growing by 10 up to 50.
  insert into public.day_steps as s (child_id, campaign_id, day, step, xp)
  values (p_child, c.id, today - c.start_date + 1, 'tree', 10)
  on conflict (child_id, campaign_id, day, step) do update set xp = s.xp + 10 where s.xp < 50;
  get diagnostics paid = row_count; -- 0 when today's 50 are used up

  return json_build_object('progress', prog, 'done', fin, 'placed', hung, 'xp', 10 * paid);
end;
$$;
grant execute on function public.help_tree(uuid, text) to authenticated;
