-- APPLIED 2026-12-07 over the REST API (checked nothing else pointed at the duplicate before deleting it): 2 children moved.
-- Kept as the record. Do not run again: the duplicate id no longer exists.
--
-- One-off data fix (not a migration): a parent added "നെടുമ്പാല" as a church under Mananthavady mekhala.
-- It is Nedumpala in Kalpetta mekhala, so its 2 children move there.

begin;

update public.children set parish_id = '852f4ef7-1b11-4fab-8031-2f8e3e7452dc' where parish_id = 'd2d3c9fe-32c6-441d-9698-464a187bc95c';
delete from public.shakhas where id = 'd2d3c9fe-32c6-441d-9698-464a187bc95c';

commit;
