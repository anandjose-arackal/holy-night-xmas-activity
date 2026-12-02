-- Parents may add a missing parish (shakha) but no longer a diocese or meghala: they made duplicates and
-- misspellings (see supabase/data-fixes). Missing dioceses and meghalas are added by an admin in the SQL editor.
-- Same as add_region in 011_review_fixes.sql, with the diocese and meghala branches removed.
create or replace function public.add_region(p_level text, p_name text, p_parent uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  nm   text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_slug text;
  hit  record;
  out  uuid;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if p_level is distinct from 'parish' then
    raise exception 'only a parish can be added' using errcode = '42501';
  end if;
  if length(nm) < 2 or length(nm) > 80 then
    raise exception 'name must be 2 to 80 characters' using errcode = '22023';
  end if;
  if p_parent is null or not exists (select 1 from public.meghalas where id = p_parent) then
    raise exception 'unknown parent' using errcode = '22023';
  end if;

  -- Same name already there?
  select id, meghala_id as parent into hit from public.shakhas where lower(name) = lower(nm);
  if hit.id is not null then
    if hit.parent = p_parent then
      return hit.id;
    end if;
    raise exception 'name already used elsewhere' using errcode = '23505';
  end if;

  -- A unique slug like fest_hub's: lowercase letters and digits joined by "-", plus a short tail if taken or empty.
  v_slug := btrim(regexp_replace(lower(nm), '[^a-z0-9]+', '-', 'g'), '-');
  if v_slug = '' or exists (select 1 from public.shakhas s where s.slug = v_slug) then
    v_slug := btrim(v_slug || '-' || substr(md5(random()::text), 1, 6), '-');
  end if;

  insert into public.shakhas (name, slug, meghala_id) values (nm, v_slug, p_parent) returning id into out;
  return out;
end;
$$;
