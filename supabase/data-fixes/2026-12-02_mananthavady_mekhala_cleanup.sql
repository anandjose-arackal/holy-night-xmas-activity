-- APPLIED 2026-12-02 over the REST API (checked each mekhala was empty before deleting it).
-- Kept as the record. Do not run again: these ids no longer exist.
--
-- One-off data fix (not a migration): mekhalas in Mananthavady diocese that parents typed in wrongly.

begin;

-- Empty mekhalas named after a church or a person.
delete from public.meghalas where id in (
  '5cea4261-db1a-4add-b8c4-2c076f89e3d4', -- St.jhon paul 2 charch
  '5adbf4c2-f84d-4723-a884-1f23b57a361b', -- Eva mukkudiyil
  'a0316a29-394b-4a7b-91c2-24922c0b5ec4'  -- St. Joseph church
);

-- "Nadavayal panamaram": its church Arinjermala moves to Nadavayal mekhala.
update public.shakhas set meghala_id = (select id from public.meghalas where name = 'Nadavayal' and diocese_id = 'df3f8d32-e1a4-492a-84b4-2615905bedf1')
  where meghala_id = '8ed44c0d-894a-4429-8536-ea38c988161e';
delete from public.meghalas where id = '8ed44c0d-894a-4429-8536-ea38c988161e';

-- "ST• Sebastian Church": its only church was the diocese name in Malayalam. Its one child (Divya Mp) has no
-- church now and picks one again.
update public.children set parish_id = null
  where parish_id in (select id from public.shakhas where meghala_id = 'f4a6ebe3-ed90-4cd7-90ba-109754ce0800');
delete from public.shakhas  where meghala_id = 'f4a6ebe3-ed90-4cd7-90ba-109754ce0800';
delete from public.meghalas where id = 'f4a6ebe3-ed90-4cd7-90ba-109754ce0800';

commit;

-- Later the same day: misspelled mekhalas merged. Their churches move across; the empty mekhala is deleted.
begin;
-- Manimooli -> Manimooly (St.sebastian, Palakara; St. Marys church marutha)
update public.shakhas  set meghala_id = '910c83e2-229c-438e-9d40-da86b38c2e86' where meghala_id = 'd178ce97-d698-4453-a4d7-58d483f93a53';
update public.profiles set meghala_id = '910c83e2-229c-438e-9d40-da86b38c2e86' where meghala_id = 'd178ce97-d698-4453-a4d7-58d483f93a53';
delete from public.meghalas where id = 'd178ce97-d698-4453-a4d7-58d483f93a53';
-- Manathavady -> Mananthavady (Saint Alphonsa Church Dwaraka)
update public.shakhas  set meghala_id = 'edfc50fb-08cc-415f-ac27-53774b5e3f75' where meghala_id = '9527d567-bfa0-4898-a098-662e150bc8a6';
update public.profiles set meghala_id = 'edfc50fb-08cc-415f-ac27-53774b5e3f75' where meghala_id = '9527d567-bfa0-4898-a098-662e150bc8a6';
delete from public.meghalas where id = '9527d567-bfa0-4898-a098-662e150bc8a6';
commit;

-- Then: duplicate churches merged into the real one (children, profiles and participants move; the copy is deleted).
--   St.sebastian, Palakara        -> Palankara (Manimooly)
--   St. Marys church marutha      -> Marutha (Manimooly)
--   Saint Alphonsa Church Dwaraka -> Dwaraka (Dwaraka mekhala)
begin;
create temp table church_merge (dup uuid primary key, keep uuid not null) on commit drop;
insert into church_merge values
  ('38e4025d-7599-482f-9ead-9d656ecee75d', '7ebc22cb-66e1-49be-970d-40541b222a73'),
  ('dac0a86d-b5f9-40c3-8f2b-085e62402749', 'c3a10c5d-ba4d-4bc7-be99-17aebbb4dc9c'),
  ('dbf7f591-f978-4eea-8c28-16f98139eeab', 'fad266ce-33f5-417f-be70-cd2cbdacf140');
update public.children     c set parish_id = m.keep from church_merge m where c.parish_id = m.dup;
update public.profiles     p set shakha_id = m.keep from church_merge m where p.shakha_id = m.dup;
update public.participants p set shakha_id = m.keep from church_merge m where p.shakha_id = m.dup;
delete from public.shakhas where id in (select dup from church_merge);
commit;
