-- Totals for /api/admin, so the route no longer downloads every day_steps row or pages through the Auth API.
-- Each returns one json value: PostgREST's 1000-row limit applies to set-returning functions, not to this.
-- Only the service role (the /api/admin route) may call them: admin_accounts lists every login.

-- Steps per child (count and XP, same defaults as lib/admin.ts score()) and steps per campaign day.
create or replace function public.admin_step_totals(p_campaign smallint)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'children', (
      select coalesce(json_agg(json_build_array(child_id, n, xp)), '[]'::json)
      from (
        select child_id, count(*)::int as n, sum(coalesce(xp, case when step = 'story' then 5 else 10 end))::int as xp
        from public.day_steps where campaign_id = p_campaign group by child_id
      ) s
    ),
    'daily', (
      select coalesce(json_object_agg(day, n), '{}'::json)
      from (select day, count(*)::int as n from public.day_steps where campaign_id = p_campaign group by day) d
    )
  )
$$;

-- Login of every account: { user id: email }. Phone accounts keep their hidden email; the route turns it into +number.
create or replace function public.admin_accounts()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_object_agg(id, coalesce(email, '')), '{}'::json) from auth.users
$$;

revoke execute on function public.admin_step_totals(smallint) from public, anon, authenticated;
revoke execute on function public.admin_accounts() from public, anon, authenticated;
grant execute on function public.admin_step_totals(smallint) to service_role;
grant execute on function public.admin_accounts() to service_role;
