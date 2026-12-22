-- 031: Bible reading relay. The children read the New Testament together, one after another, from Matthew 1:1.
-- The database keeps one reading pointer for everyone. Opening /relay gives the child the next 15 verses and moves the
-- pointer on; until the child finishes them, opening it again gives the same verses. A child may read as many as they like.
-- After Revelation it starts again at Matthew 1:1.
-- The first finished each day pays 500 XP: a day_steps row 'relay', so child_xp and the leaderboard count it.
-- Open 23 to 25 Dec, Kerala time. The numbers mirror lib/relayRules.ts. Change both together.
-- Run after 030_tree_xp.sql. Needs the Bible text (014, scripts/import-bible.mjs).

alter table public.day_steps
  drop constraint day_steps_xp_check,
  add constraint day_steps_xp_check check (xp between 0 and 500),
  drop constraint day_steps_step_check,
  add constraint day_steps_step_check check (
    step in ('read', 'mass', 'story', 'pray', 'share1', 'share2', 'share3', 'chest', 'feast', 'tree', 'relay')
    or step ~ '^hunt:[a-z0-9-]+:[0-9]+$'
  );

-- The New Testament's verses numbered in reading order (introductions, chapter or verse 0, left out).
create table public.relay_verses (
  pos     int primary key,
  book_id smallint not null,
  chapter smallint not null,
  verse   smallint not null
);
insert into public.relay_verses (pos, book_id, chapter, verse)
select row_number() over (order by v.book_id, v.chapter, v.verse), v.book_id, v.chapter, v.verse
from public.bible_verses v
join public.bible_books b on b.id = v.book_id
where b.testament = 'NT' and v.chapter > 0 and v.verse > 0;
do $$
begin
  if not exists (select 1 from public.relay_verses where pos = 1 and book_id = 47 and chapter = 1 and verse = 1) then
    raise exception 'Import the Bible text first: the relay must start at Matthew 1:1';
  end if;
end $$;

-- The one pointer: the next verse to hand out, and which time through the New Testament this is.
create table public.relay_pointer (
  campaign_id smallint primary key references public.advent_campaigns (id),
  next_pos    int not null default 1,
  round       int not null default 1
);

create table public.relay_reads (
  id          bigint generated always as identity primary key,
  child_id    uuid     not null references public.children (id) on delete cascade,
  campaign_id smallint not null references public.advent_campaigns (id),
  round       int      not null,
  start_pos   int      not null,
  assigned_at timestamptz not null default now(),
  done_at     timestamptz,
  unique (campaign_id, round, start_pos) -- no two children get the same verses
);
create unique index relay_reads_unfinished on public.relay_reads (child_id, campaign_id) where done_at is null; -- one at a time
create index relay_reads_child on public.relay_reads (child_id);

-- No policies: clients read and write only through the two functions below.
alter table public.relay_verses enable row level security;
alter table public.relay_pointer enable row level security;
alter table public.relay_reads enable row level security;

-- The verses this child is reading: the ones not finished yet, else the next 15 from the pointer.
create function public.relay_open(p_child uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  c     public.advent_campaigns%rowtype;
  today date;
  r     public.relay_reads%rowtype;
  ptr   public.relay_pointer%rowtype;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;
  today := (now() at time zone c.tz)::date;
  if today < c.christmas_date - 2 or today > c.christmas_date then -- 23 to 25 Dec
    raise exception 'closed' using errcode = '22023';
  end if;

  select * into r from public.relay_reads where child_id = p_child and campaign_id = c.id and done_at is null;
  if not found then
    -- Locking the pointer row makes children opening at the same moment take turns.
    insert into public.relay_pointer (campaign_id) values (c.id) on conflict do nothing;
    select * into ptr from public.relay_pointer where campaign_id = c.id for update;
    -- The same child may have opened it twice at once: look again now that we hold the lock.
    select * into r from public.relay_reads where child_id = p_child and campaign_id = c.id and done_at is null;
    if not found then
      insert into public.relay_reads (child_id, campaign_id, round, start_pos)
      values (p_child, c.id, ptr.round, ptr.next_pos)
      returning * into r;
      if exists (select 1 from public.relay_verses where pos = ptr.next_pos + 15) then
        update public.relay_pointer set next_pos = ptr.next_pos + 15 where campaign_id = c.id;
      else
        update public.relay_pointer set next_pos = 1, round = ptr.round + 1 where campaign_id = c.id;
      end if;
    end if;
  end if;

  return json_build_object(
    'wait', greatest(0, ceil(60 - extract(epoch from now() - r.assigned_at)))::int,
    'paid', exists (select 1 from public.day_steps
                    where child_id = p_child and campaign_id = c.id and day = today - c.start_date + 1 and step = 'relay'),
    'round', r.round,
    'percent', floor(100.0 * (r.start_pos - 1) / (select max(pos) from public.relay_verses))::int,
    'verses', (
      select json_agg(json_build_object('book', b.name, 'chapter', v.chapter, 'verse', v.verse, 'text', v.text) order by p.pos)
      from public.relay_verses p
      join public.bible_verses v on v.book_id = p.book_id and v.chapter = p.chapter and v.verse = p.verse
      join public.bible_books b on b.id = p.book_id
      where p.pos between r.start_pos and r.start_pos + 14
    )
  );
end;
$$;

-- The child finished their verses. Returns the XP paid: 500 for the first of the day, 0 for more.
-- No closing-time check: verses taken just before midnight can still be finished, and count for Christmas Day.
create function public.relay_done(p_child uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  c    public.advent_campaigns%rowtype;
  r    public.relay_reads%rowtype;
  paid int;
begin
  if not exists (select 1 from public.children where id = p_child and guardian_id = auth.uid()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  select * into c from public.advent_campaigns where active;
  if not found then
    raise exception 'no active campaign' using errcode = '22023';
  end if;
  select * into r from public.relay_reads where child_id = p_child and campaign_id = c.id and done_at is null for update;
  if not found then
    return 0; -- a retried request: already finished
  end if;
  if now() < r.assigned_at + interval '60 seconds' then
    raise exception 'too fast' using errcode = '22023';
  end if;
  update public.relay_reads set done_at = now() where id = r.id;
  insert into public.day_steps (child_id, campaign_id, day, step, xp)
  values (p_child, c.id, least((now() at time zone c.tz)::date, c.christmas_date) - c.start_date + 1, 'relay', 500)
  on conflict do nothing;
  get diagnostics paid = row_count;
  return 500 * paid;
end;
$$;

revoke execute on function public.relay_open(uuid) from public, anon;
revoke execute on function public.relay_done(uuid) from public, anon;
grant execute on function public.relay_open(uuid) to authenticated;
grant execute on function public.relay_done(uuid) to authenticated;
