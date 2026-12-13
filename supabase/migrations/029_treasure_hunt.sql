-- 029: Bible Treasure Hunt (വചനനിധി തേടി). Run after 028_fix_luke_11_36.sql. Adds only; drops nothing.
--
-- The questions, answers and clues live in content/hunt.ts and only the server route app/api/hunt reads them.
-- That route (service role key) keeps each child's play here: clues opened and the answer given, so a reload
-- neither resets the clues nor lets a question be answered twice.
-- XP: a right answer writes one day_steps row 'hunt:<hunt>:<question>' (20-100 XP) on the day it was answered,
-- so child_xp and the leaderboard count it with no change. The primary key makes it pay once.

create table public.hunt_play (
  child_id    uuid     not null references public.children (id) on delete cascade,
  campaign_id smallint not null references public.advent_campaigns (id),
  hunt        text     not null,
  q           smallint not null check (q between 0 and 49),
  revealed    smallint not null default 1 check (revealed between 1 and 5),
  picked      smallint check (picked between 0 and 3),
  xp          smallint check (xp between 0 and 100),
  updated_at  timestamptz not null default now(),
  primary key (child_id, campaign_id, hunt, q)
);
-- No policies: browsers cannot read or write it, only the server route with the service role key.
alter table public.hunt_play enable row level security;

alter table public.day_steps
  drop constraint day_steps_step_check,
  add constraint day_steps_step_check check (
    step in ('read', 'mass', 'story', 'pray', 'share1', 'share2', 'share3', 'chest', 'feast')
    or step ~ '^hunt:[a-z0-9-]+:[0-9]+$'
  );
