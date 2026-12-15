-- Novus has two tracks, Tech and Marketing. Finance is a Marketing focus.
-- Deploy the app version that reads through src/lib/tracks.ts first: the check
-- constraints below reject a "Finance" write from an older build.
--
-- Anyone tagged Finance keeps that as a skill, so the specialism is not lost.
-- Every changed value is copied to two_tracks_backup. To undo, drop the three
-- constraints and restore the columns from its `before` values.

begin;

create table if not exists public.two_tracks_backup (
  table_name text not null,
  row_id     text not null,
  before     jsonb not null,
  saved_at   timestamptz not null default now(),
  primary key (table_name, row_id)
);
alter table public.two_tracks_backup enable row level security;
revoke all on public.two_tracks_backup from anon, authenticated;

-- The department pause blocks writes to Marketing rows, including this one.
alter table public.team        disable trigger department_pause;
alter table public.businesses  disable trigger department_pause;

insert into public.two_tracks_backup (table_name, row_id, before)
select 'team', id, jsonb_build_object('divisions', divisions, 'skills', skills)
  from public.team where 'Finance' = any(divisions)
on conflict do nothing;

update public.team set
  divisions = (
    select array_agg(track order by first_seen) from (
      select case when d = 'Finance' then 'Marketing' else d end as track, min(n) as first_seen
        from unnest(divisions) with ordinality as u(d, n) group by 1
    ) merged),
  skills = case when 'Finance' = any(coalesce(skills, '{}')) then skills
                else array_append(coalesce(skills, '{}'), 'Finance') end,
  updated_at = now()
where 'Finance' = any(divisions);

insert into public.two_tracks_backup (table_name, row_id, before)
select 'businesses', id, jsonb_build_object('project_tracks', project_tracks, 'track_projects', track_projects)
  from public.businesses
 where 'Finance' = any(project_tracks) or coalesce(track_projects, '{}'::jsonb) ? 'Finance'
on conflict do nothing;

-- A business with both records keeps its Marketing one; the Finance one stays
-- in the backup table.
update public.businesses set
  project_tracks = (
    select array_agg(track order by first_seen) from (
      select case when t = 'Finance' then 'Marketing' else t end as track, min(n) as first_seen
        from unnest(project_tracks) with ordinality as u(t, n) group by 1
    ) merged),
  track_projects = case when coalesce(track_projects, '{}'::jsonb) ? 'Finance'
    then jsonb_build_object('Marketing', track_projects->'Finance') || (track_projects - 'Finance')
    else track_projects end,
  updated_at = now()
where 'Finance' = any(project_tracks) or coalesce(track_projects, '{}'::jsonb) ? 'Finance';

do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'businesses' and column_name = 'division') then
    execute $q$
      insert into public.two_tracks_backup (table_name, row_id, before)
      select 'businesses.division', id, jsonb_build_object('division', division)
        from public.businesses where division = 'Finance' on conflict do nothing $q$;
    execute $q$ update public.businesses set division = 'Marketing' where division = 'Finance' $q$;
  end if;
end;
$$;

-- assignments was dropped by 20261215190000_remove_pods.sql, which may run first.
do $$
begin
  if to_regclass('public.assignments') is not null then
    execute $q$ alter table public.assignments disable trigger department_pause $q$;
    execute $q$
      insert into public.two_tracks_backup (table_name, row_id, before)
      select 'assignments', id, jsonb_build_object('track', track)
        from public.assignments where track = 'Finance' on conflict do nothing $q$;
    execute $q$ update public.assignments set track = 'Marketing' where track = 'Finance' $q$;
    execute $q$ alter table public.assignments enable trigger department_pause $q$;
    execute $q$ alter table public.assignments drop constraint if exists assignments_two_tracks $q$;
    execute $q$ alter table public.assignments add constraint assignments_two_tracks check (track <> 'Finance') $q$;
  end if;
end;
$$;

alter table public.team        enable trigger department_pause;
alter table public.businesses  enable trigger department_pause;

alter table public.team        drop constraint if exists team_two_tracks;
alter table public.businesses  drop constraint if exists businesses_two_tracks;
alter table public.team        add constraint team_two_tracks        check (not ('Finance' = any(divisions)));
alter table public.businesses  add constraint businesses_two_tracks  check (not ('Finance' = any(project_tracks)));

notify pgrst, 'reload schema';

commit;
