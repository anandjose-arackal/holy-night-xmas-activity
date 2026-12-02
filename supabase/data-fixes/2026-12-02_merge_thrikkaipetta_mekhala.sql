-- APPLIED 2026-12-02 over the REST API (checked before each delete): 2 children moved; nothing else pointed at the duplicates.
-- Kept as the record. Do not run again: the duplicate ids no longer exist.
--
-- One-off data fix (not a migration): a parent added a "Thrikkaipetta" mekhala in Mananthavady diocese with one
-- church, "St.jhon paul 2 charch". Thrikkaipetta is a church in Kalpetta mekhala, so its children move to that
-- church and the duplicate church and mekhala are deleted.

begin;

-- duplicate church -> Kalpetta mekhala's Thrikkaipetta church
update public.children     set parish_id = 'c72d673c-f9ce-4e9f-ad10-51064f2c841c' where parish_id = 'ceb631df-b53f-4bcb-a837-21c3f4628cb9';
update public.profiles     set shakha_id = 'c72d673c-f9ce-4e9f-ad10-51064f2c841c' where shakha_id = 'ceb631df-b53f-4bcb-a837-21c3f4628cb9';
update public.participants set shakha_id = 'c72d673c-f9ce-4e9f-ad10-51064f2c841c' where shakha_id = 'ceb631df-b53f-4bcb-a837-21c3f4628cb9';
-- duplicate Thrikkaipetta mekhala -> Kalpetta mekhala
update public.profiles set meghala_id = '8142605b-0f11-4464-9f5e-c397d42264b9' where meghala_id = '3d50888f-d421-4907-af92-bdbad4febb4c';

delete from public.shakhas  where id = 'ceb631df-b53f-4bcb-a837-21c3f4628cb9';
delete from public.meghalas where id = '3d50888f-d421-4907-af92-bdbad4febb4c';

commit;
