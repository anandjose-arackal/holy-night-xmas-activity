-- 033: the Bible relay reads the whole Bible, from Genesis 1:1 to the end of Revelation, then starts again.
-- Each portion is 10 verses in the Old Testament and 15 in the New; none crosses from Malachi into Matthew.
-- On 23 Dec a child reads one portion; on 24 and 25 Dec as many as they like. Mirrors lib/relayRules.ts.
-- Run after 032_relay_no_time_limit.sql and before the first reading: a reading stores its place in the old list.

begin;
do $$
begin
  if exists (select 1 from public.relay_reads) then
    raise exception 'Children have already started reading: changing the list now would change their verses';
  end if;
end $$;

delete from public.relay_verses;
insert into public.relay_verses (pos, book_id, chapter, verse)
select row_number() over (order by book_id, chapter, verse), book_id, chapter, verse
from public.bible_verses
where chapter > 0 and verse > 0;
update public.relay_pointer set next_pos = 1, round = 1;

do $$
begin
  if not exists (select 1 from public.relay_verses where pos = 1 and book_id = 1 and chapter = 1 and verse = 1) then
    raise exception 'The Old Testament is not in bible_verses: the relay must start at Genesis 1:1';
  end if;
end $$;

-- The verses this child is reading: the ones not finished yet, else the next from the pointer.
-- 23 Dec gives each child one portion: opening the relay again that day returns the finished one with 'done'.
create or replace function public.relay_open(p_child uuid)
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
  last_ot  int; -- the last verse of the Old Testament
  last_pos int; -- the last verse of this child's portion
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

  select max(pos) into last_ot from public.relay_verses where book_id < 47; -- 47 is Matthew

  select * into r from public.relay_reads where child_id = p_child and campaign_id = c.id and done_at is null;
  if not found and today = c.christmas_date - 2 then -- 23 Dec: one portion each
    select * into r from public.relay_reads where child_id = p_child and campaign_id = c.id order by id desc limit 1;
  end if;
  if r.id is null then
    -- Locking the pointer row makes children opening at the same moment take turns.
    insert into public.relay_pointer (campaign_id) values (c.id) on conflict do nothing;
    select * into ptr from public.relay_pointer where campaign_id = c.id for update;
    -- The same child may have opened it twice at once: look again now that we hold the lock.
    select * into r from public.relay_reads where child_id = p_child and campaign_id = c.id and done_at is null;
    if not found then
      insert into public.relay_reads (child_id, campaign_id, round, start_pos)
      values (p_child, c.id, ptr.round, ptr.next_pos)
      returning * into r;
      last_pos := case when ptr.next_pos <= last_ot then least(ptr.next_pos + 9, last_ot) else ptr.next_pos + 14 end;
      if exists (select 1 from public.relay_verses where pos = last_pos + 1) then
        update public.relay_pointer set next_pos = last_pos + 1 where campaign_id = c.id;
      else
        update public.relay_pointer set next_pos = 1, round = ptr.round + 1 where campaign_id = c.id;
      end if;
    end if;
  end if;

  last_pos := case when r.start_pos <= last_ot then least(r.start_pos + 9, last_ot) else r.start_pos + 14 end;
  return json_build_object(
    'done', r.done_at is not null,
    'paid', exists (select 1 from public.day_steps
                    where child_id = p_child and campaign_id = c.id and day = today - c.start_date + 1 and step = 'relay'),
    'round', r.round,
    'percent', floor(100.0 * (r.start_pos - 1) / (select max(pos) from public.relay_verses))::int,
    'verses', (
      select json_agg(json_build_object('book', b.name, 'chapter', v.chapter, 'verse', v.verse, 'text', v.text) order by p.pos)
      from public.relay_verses p
      join public.bible_verses v on v.book_id = p.book_id and v.chapter = p.chapter and v.verse = p.verse
      join public.bible_books b on b.id = p.book_id
      where p.pos between r.start_pos and last_pos
    )
  );
end;
$$;
commit;
