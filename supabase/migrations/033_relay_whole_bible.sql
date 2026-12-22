-- 033: the Bible relay reads the whole Bible, from Genesis 1:1 to the end of Revelation, then starts again.
-- Only the numbered verse list of 031 changes; relay_open and relay_done stay as they are.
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
commit;
