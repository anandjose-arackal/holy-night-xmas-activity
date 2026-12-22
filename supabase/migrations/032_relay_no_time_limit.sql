-- 032: the Bible relay has no waiting time any more: the phone checks that the child reads aloud instead (app/relay).
-- relay_done is 031's function without the 60 second check. Run after 031_bible_relay.sql.

-- The child finished their verses. Returns the XP paid: 500 for the first of the day, 0 for more.
-- No closing-time check: verses taken just before midnight can still be finished, and count for Christmas Day.
create or replace function public.relay_done(p_child uuid)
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
  update public.relay_reads set done_at = now() where id = r.id;
  insert into public.day_steps (child_id, campaign_id, day, step, xp)
  values (p_child, c.id, least((now() at time zone c.tz)::date, c.christmas_date) - c.start_date + 1, 'relay', 500)
  on conflict do nothing;
  get diagnostics paid = row_count;
  return 500 * paid;
end;
$$;
