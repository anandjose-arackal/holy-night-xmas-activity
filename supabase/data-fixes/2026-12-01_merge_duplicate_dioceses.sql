-- APPLIED 2026-12-01 over the REST API (same moves, checked after each step): 28 -> 20 dioceses; meghalas 295, parishes 1709, children 2416 unchanged.
-- Kept as the record. Do not run again: the duplicate ids no longer exist, so it would only fail its checks.
-- One-off data fix (not a migration): merge dioceses that parents added with a wrong spelling, or as a place
-- instead of a diocese, into the real diocese. Run once in the Supabase SQL editor. It runs in one transaction
-- and rolls back by itself if any check below fails.
--
-- Only three columns point at public.dioceses: meghalas.diocese_id, profiles.diocese_id, participants.diocese_id.
-- Children point at a parish (shakha), so moving the duplicate's meghalas under the real diocese moves them too.
-- No meghala, parish, child or profile row is deleted: only the emptied duplicate diocese rows.
-- Meghalas keep their own names; near-duplicate meghalas/parishes are a separate clean-up.

begin;

create temp table diocese_merge (dup uuid primary key, keep uuid not null) on commit drop;
insert into diocese_merge (dup, keep) values
  -- misspellings
  ('7ae99cb1-2f5a-44a2-946c-c40ad04495b5', 'd12c7ad6-ed3c-4f49-b1ca-062170136156'), -- Kothamangalan -> Kothamangalam
  ('99856f34-958f-47a7-afbf-f974cf370188', 'df3f8d32-e1a4-492a-84b4-2615905bedf1'), -- Manathavady   -> Mananthavady
  ('117a6ab6-a4f8-4ef3-a0de-35792d36f236', '18ceb9bb-09bc-4ec6-a51c-df1c8a07efeb'), -- Thlassery     -> Thalassery
  ('404342e8-d622-4985-b1ed-94b222863fa5', '51cb5571-95c0-4082-843f-63a79b0e63c9'), -- ഇടുക്കി        -> Idukki
  -- places added as a diocese
  ('9bca2193-6b40-447b-87ba-0aad4630ac39', 'df3f8d32-e1a4-492a-84b4-2615905bedf1'), -- Wayanad       -> Mananthavady
  ('edc170bf-8bdf-4640-98e8-4c2ce339aaf7', '51cb5571-95c0-4082-843f-63a79b0e63c9'), -- Nedumkandam   -> Idukki
  ('6bb46b03-ad46-4d91-a514-98a3455a5552', '2b00b99e-5a69-4af3-ac4b-a2a8ca2609eb'), -- Aruvithura    -> Pala
  ('b1cac7b4-cd46-4b92-9367-7711cbc47286', '2b00b99e-5a69-4af3-ac4b-a2a8ca2609eb'); -- Bharnanaganam -> Pala

-- Snapshot before.
create temp table before_counts on commit drop as
select (select count(*) from public.dioceses)  as dioceses,
       (select count(*) from public.meghalas)  as meghalas,
       (select count(*) from public.shakhas)   as shakhas,
       (select count(*) from public.children)  as children,
       (select count(*) from public.children where parish_id is not null) as children_with_parish,
       (select count(*) from public.profiles where diocese_id is not null) as profiles_with_diocese,
       (select count(*) from public.participants where diocese_id is not null) as participants_with_diocese;

create temp table before_per_keep on commit drop as
select k.keep, count(c.id) as children
from (select distinct keep from diocese_merge) k
join public.meghalas m on m.diocese_id in (select k.keep union select dup from diocese_merge where keep = k.keep)
join public.shakhas s on s.meghala_id = m.id
join public.children c on c.parish_id = s.id
group by k.keep;

update public.meghalas     t set diocese_id = d.keep from diocese_merge d where t.diocese_id = d.dup;
update public.profiles     t set diocese_id = d.keep from diocese_merge d where t.diocese_id = d.dup;
update public.participants t set diocese_id = d.keep from diocese_merge d where t.diocese_id = d.dup;
delete from public.dioceses where id in (select dup from diocese_merge);

-- Checks: only the duplicate diocese rows are gone, every child is now under the kept diocese.
do $$
declare b record; a record; bad int;
begin
  select * into b from before_counts;
  select (select count(*) from public.dioceses) as dioceses,
         (select count(*) from public.meghalas) as meghalas,
         (select count(*) from public.shakhas) as shakhas,
         (select count(*) from public.children) as children,
         (select count(*) from public.children where parish_id is not null) as children_with_parish,
         (select count(*) from public.profiles where diocese_id is not null) as profiles_with_diocese,
         (select count(*) from public.participants where diocese_id is not null) as participants_with_diocese
    into a;
  if a.dioceses <> b.dioceses - (select count(*) from diocese_merge) then raise exception 'dioceses % -> %', b.dioceses, a.dioceses; end if;
  if (a.meghalas, a.shakhas, a.children, a.children_with_parish, a.profiles_with_diocese, a.participants_with_diocese)
     is distinct from (b.meghalas, b.shakhas, b.children, b.children_with_parish, b.profiles_with_diocese, b.participants_with_diocese)
  then raise exception 'row counts changed: before % after %', b, a; end if;

  select count(*) into bad from before_per_keep p
  where p.children <> (select count(c.id) from public.meghalas m join public.shakhas s on s.meghala_id = m.id
                       join public.children c on c.parish_id = s.id where m.diocese_id = p.keep);
  if bad > 0 then raise exception '% kept dioceses have a different child count', bad; end if;
  raise notice 'ok: before % after %', b, a;
end $$;

-- Result for the record.
select d.name, count(distinct m.id) as meghalas, count(c.id) as children
from public.dioceses d
left join public.meghalas m on m.diocese_id = d.id
left join public.shakhas s on s.meghala_id = m.id
left join public.children c on c.parish_id = s.id
where d.id in (select keep from diocese_merge)
group by d.name order by d.name;

commit;
