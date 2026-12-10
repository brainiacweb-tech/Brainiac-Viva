-- M3–M7: defense options, group ownership of question areas, fix-list progress, supervisor comments,
-- and a consent-aware team stats RPC.

alter table public.defense_sessions
  add column if not exists present_first boolean not null default false,
  add column if not exists team boolean not null default false;

-- Who owns which question area in a group (members can reassign).
create table public.area_owners (
  project_id uuid not null references public.projects (id) on delete cascade,
  area text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (project_id, area)
);
create index on public.area_owners (user_id);

-- Progress on the "Fix before defense" checklist (items live in coach_outputs section 'fixes').
create table public.fix_status (
  project_id uuid not null references public.projects (id) on delete cascade,
  item_key text not null,
  done boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (project_id, item_key)
);
create index on public.fix_status (updated_by);

-- Supervisor comments on a supervisee's project.
create table public.supervisor_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.supervisor_comments (project_id, created_at desc);
create index on public.supervisor_comments (author_id);

alter table public.area_owners enable row level security;
alter table public.fix_status enable row level security;
alter table public.supervisor_comments enable row level security;

create policy ao_member on public.area_owners for all to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id));

create policy fs_member on public.fix_status for all to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id) and updated_by = (select auth.uid()));
create policy fs_lecturer_read on public.fix_status for select to authenticated
  using (private.lecturer_can_see_project(project_id));

-- Lecturers in the student's room can read the fix-list (never the documents).
create policy coach_lecturer_fixes on public.coach_outputs for select to authenticated
  using (section = 'fixes' and private.lecturer_can_see_project(project_id));

create policy sc_read on public.supervisor_comments for select to authenticated
  using (private.is_project_member(project_id) or private.lecturer_can_see_project(project_id));
create policy sc_insert on public.supervisor_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and (private.lecturer_can_see_project(project_id) or private.is_project_member(project_id)));
create policy sc_delete_own on public.supervisor_comments for delete to authenticated
  using (author_id = (select auth.uid()));

grant select, insert, update, delete on public.area_owners, public.fix_status, public.supervisor_comments to authenticated;
grant all on public.area_owners, public.fix_status, public.supervisor_comments to service_role;

-- Team view for a group: each member's session count and latest verdict. Members only.
create or replace function public.project_member_stats(p_project uuid)
returns table (user_id uuid, full_name text, avatar text, member_role text, sessions int, last_score int, last_criteria jsonb, avg_score numeric)
language sql stable security definer set search_path = public as $$
  select
    pm.user_id,
    p.full_name,
    coalesce(p.avatar_url, p.avatar_url_google),
    pm.member_role,
    (select count(*)::int from public.defense_sessions s where s.project_id = p_project and s.user_id = pm.user_id),
    (select v.score from public.verdicts v join public.defense_sessions s on s.id = v.session_id
       where s.project_id = p_project and s.user_id = pm.user_id order by v.created_at desc limit 1),
    (select v.criteria from public.verdicts v join public.defense_sessions s on s.id = v.session_id
       where s.project_id = p_project and s.user_id = pm.user_id order by v.created_at desc limit 1),
    (select round(avg(v.score), 1) from public.verdicts v join public.defense_sessions s on s.id = v.session_id
       where s.project_id = p_project and s.user_id = pm.user_id)
  from public.project_members pm
  join public.profiles p on p.id = pm.user_id
  where pm.project_id = p_project
    and private.is_project_member(p_project);
$$;
revoke execute on function public.project_member_stats(uuid) from public, anon;
grant execute on function public.project_member_stats(uuid) to authenticated;
