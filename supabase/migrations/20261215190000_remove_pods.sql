-- Retire the Marketing pods workspace: pods, rosters (LITs), meetings,
-- attendance, assignments, and the grant, outreach and content trackers.
-- Every row was exported on 2026-12-15 to the "Marketing pods archive
-- (Dec 2026)" sheet in the Novus Drive. Marketing work now lives in the
-- tracker sheet behind /members/marketing.
--
-- certified_hour_entries is untouched: it is append-only, and it keeps the
-- hours members earned in pod meetings.
--
-- Replay-safe: every statement checks before it acts.

-- Businesses: a pod LIT could read every business. Nobody leads a pod now.
drop policy if exists businesses_scoped_select on public.businesses;
create policy businesses_scoped_select on public.businesses
  for select to authenticated
  using (
    deleted_at is null
    and (
      my_auth_role() = any (array['owner', 'admin'])
      or is_tech_lead()
      or my_team_id() = any (coalesce(assignees, '{}'::text[]))
    )
  );

-- member_contributions read meetings, assignments and pod leadership. Hours
-- (meeting hours included) still come from the ledger.
drop view if exists public.member_contributions;
create view public.member_contributions with (security_invoker = on) as
with hours as (
  select member_id,
         round(coalesce(sum(hours), 0), 2) as hours_total,
         round(coalesce(sum(hours) filter (where source = 'meeting'), 0), 2) as hours_meeting,
         round(coalesce(sum(hours) filter (where source = 'task'), 0), 2) as hours_task,
         round(coalesce(sum(hours) filter (where source = 'project'), 0), 2) as hours_project,
         max(occurred_on) as hours_last
    from public.member_hours_ledger
   group by member_id
), projects as (
  select b.member_id,
         count(*) filter (where b.tech_status = 'Live') as projects_live,
         count(*) filter (where b.tech_status = any (array['Assigned', 'Draft Ready', 'With Client'])) as projects_active,
         count(*) as projects_total,
         max(b.last_touched) as last_project
    from (select unnest(assignees) as member_id,
                 tech_status,
                 coalesce(last_touched_at, updated_at, created_at)::date as last_touched
            from public.businesses
           where deleted_at is null and not coalesce(archived, false)) b
   group by b.member_id
), strikes as (
  select member_id,
         coalesce(sum(points), 0) as infraction_points,
         count(*) as infraction_count
    from public.member_strikes
   group by member_id
)
select t.id as member_id,
       coalesce(h.hours_total, 0) as hours_total,
       coalesce(h.hours_meeting, 0) as hours_meeting,
       coalesce(h.hours_task, 0) as hours_task,
       coalesce(h.hours_project, 0) as hours_project,
       coalesce(pr.projects_live, 0) as projects_live,
       coalesce(pr.projects_active, 0) as projects_active,
       coalesce(pr.projects_total, 0) as projects_total,
       coalesce(st.infraction_points, 0) as infraction_points,
       coalesce(st.infraction_count, 0) as infraction_count,
       ((coalesce(pr.projects_live, 0) * 10 + coalesce(pr.projects_active, 0) * 3)::numeric
         + coalesce(h.hours_total, 0))::numeric(10, 2) as work_score,
       greatest(coalesce(h.hours_last, '1900-01-01'::date),
                coalesce(pr.last_project, '1900-01-01'::date)) as last_activity,
       coalesce(h.hours_total, 0) = 0 and coalesce(pr.projects_total, 0) = 0 as no_recorded_work
  from public.team t
  left join hours h on h.member_id = t.id
  left join projects pr on pr.member_id = t.id
  left join strikes st on st.member_id = t.id
 where t.deleted_at is null;

revoke all on public.member_contributions from public, anon, authenticated;
grant select on public.member_contributions to authenticated;
grant all on public.member_contributions to service_role;

-- New chapters no longer copy a pod structure.
create or replace function public.create_chapter(p_name text, p_slug text, p_city text, p_state text)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare v_id text := 'chapter_' || replace(p_slug, '-', '_');
declare v_order integer;
begin
  if not is_trusted_writer() then raise exception 'not authorized'; end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_slug), '') = '' then raise exception 'chapter needs a name'; end if;
  select coalesce(max(sort_order), 0) + 1 into v_order from public.chapters;
  insert into public.chapters (id, name, slug, city, state, status, sort_order, created_at, updated_at)
  values (v_id, trim(p_name), p_slug, trim(coalesce(p_city, '')), upper(trim(coalesce(p_state, ''))),
          'Launching', v_order, now(), now());
  return v_id;
end;
$function$;

revoke all on function public.create_chapter(text, text, text, text) from public, anon;
grant execute on function public.create_chapter(text, text, text, text) to authenticated, service_role;

-- Tables. Their triggers, policies and realtime publication entries go with them.
drop table if exists public.pod_attendance;
drop table if exists public.pod_meetings;
drop table if exists public.pod_members;
drop table if exists public.pod_outreach_records;
drop table if exists public.pod_content_items;
drop table if exists public.grant_opportunities;
drop table if exists public.assignments;
drop table if exists public.pods;

-- The department pause guard stays on businesses, team, member_strikes and
-- automation_deliveries. Its pod branches go.
create or replace function public.guard_department_workflows()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  r jsonb;
  affected boolean := false;
begin
  if public.department_workflows_paused() then
    if tg_table_name = 'businesses' then
      affected := (tg_op = 'UPDATE' and
        (new.assignees is distinct from old.assignees or new.tech_priority is distinct from old.tech_priority))
        or (tg_op = 'INSERT' and cardinality(new.assignees) > 0);
    elsif tg_table_name = 'automation_deliveries' then
      -- Suppress the claim itself so the sender skips the recipient without
      -- recording a failed delivery. Finance-only members keep their notices.
      if new.automation_id = 'project_draft_ready' or
         (new.automation_id in ('infraction_issued','service_hours_summary') and exists (
            select 1 from public.team t where lower(t.email) = lower(new.recipient)
            and t.divisions && array['Marketing','Tech']::text[]
         )) then return null; end if;
    else
      for r in select v from (values
        (case when tg_op <> 'INSERT' then to_jsonb(old) end),
        (case when tg_op <> 'DELETE' then to_jsonb(new) end)
      ) as rows(v) where v is not null loop
        if tg_table_name = 'team' then
          affected := (r->'divisions') ?| array['Tech','Marketing'] and
            (tg_op <> 'UPDATE' or (to_jsonb(old) - array['auth_uid','updated_at']) is distinct from
                                   (to_jsonb(new) - array['auth_uid','updated_at']));
        elsif tg_table_name = 'member_strikes' then
          affected := exists (select 1 from public.team t where t.id = r->>'member_id'
            and t.divisions && array['Marketing','Tech']::text[]);
        end if;
        exit when affected;
      end loop;
    end if;
    if affected then raise exception using errcode = 'P0001', message = 'Tech and Marketing workflows are temporarily paused. Project statuses remain available.'; end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;

-- Functions that only served those tables.
drop function if exists public.create_chapter_with_pods(text, text, text, text);
drop function if exists public.save_pod_attendance(text, jsonb, text, numeric);
drop function if exists public.set_assignment_completion(text, boolean);
drop function if exists public.set_assignment_workflow_status(text, text);
drop function if exists public.reconcile_task_certified_hours();
drop function if exists public.assignments_protect_columns();
drop function if exists public.pods_protect_columns();
drop function if exists public.enforce_assignment_capacity();
drop function if exists public.enforce_member_claim_integrity();
drop function if exists public.my_led_pods();
drop function if exists public.my_pods();
