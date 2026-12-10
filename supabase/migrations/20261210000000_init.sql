-- Brainiac Viva — initial schema
-- RLS is enabled on EVERY table. Helper functions are SECURITY DEFINER with a fixed search_path
-- so policies can check membership without recursive RLS evaluation.

-- gen_random_uuid() is built into Postgres 13+, so no extension is needed.

-- ───────────────────────── Enums ─────────────────────────
create type public.user_role as enum ('student', 'lecturer', 'admin');
create type public.lecturer_status as enum ('pending', 'approved', 'rejected');
create type public.study_level as enum ('BSc', 'HND', 'MSc', 'MPhil', 'Other');
create type public.document_kind as enum ('chapters', 'slides', 'other');
create type public.strictness as enum ('gentle', 'standard', 'hard');
create type public.session_length as enum ('quick', 'full', 'marathon');
create type public.answer_mode as enum ('type', 'voice');
create type public.session_status as enum ('active', 'paused', 'completed', 'abandoned');

-- ───────────────────────── Tables ─────────────────────────
create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  country text not null default 'Ghana',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url_google text,
  role public.user_role,                       -- null until onboarding is complete
  lecturer_status public.lecturer_status,      -- only set for lecturers
  institution_id uuid references public.institutions (id) on delete set null,
  department text,
  programme text,
  level public.study_level,
  avatar_url text,
  is_pro boolean not null default false,
  onboarded boolean not null default false,
  settings jsonb not null default '{}'::jsonb, -- voice, theme, panelist voices
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 300),
  department text,
  level public.study_level,
  defense_date date,
  abstract text,
  analysis jsonb,
  status text not null default 'draft' check (status in ('draft', 'parsing', 'analysing', 'ready', 'error')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table public.project_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  email text,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_by uuid not null references public.profiles (id) on delete cascade,
  accepted_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind public.document_kind not null,
  file_name text not null,
  storage_path text not null,
  parsed_text text,
  chapters jsonb,
  pages int,
  status text not null default 'uploaded' check (status in ('uploaded', 'parsing', 'parsed', 'error')),
  created_at timestamptz not null default now()
);

create table public.coach_outputs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  section text not null,
  content jsonb not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  lecturer_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  join_code text not null unique,
  rubric jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.defense_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  room_id uuid references public.rooms (id) on delete set null,
  strictness public.strictness not null default 'standard',
  length public.session_length not null default 'quick',
  mode public.answer_mode not null default 'type',
  focus_areas text[] not null default '{}',
  status public.session_status not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  token_usage jsonb not null default '{}'::jsonb
);

create table public.turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.defense_sessions (id) on delete cascade,
  idx int not null,
  speaker text not null,
  reaction text,
  question text not null,
  target_area text,
  follow_up boolean not null default false,
  addressed_to uuid references public.profiles (id) on delete set null,
  answer text,
  answer_seconds int,
  skipped boolean not null default false,
  score int check (score between 0 and 10),
  feedback text,
  improved_answer text,
  created_at timestamptz not null default now(),
  unique (session_id, idx)
);

create table public.verdicts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.defense_sessions (id) on delete cascade,
  score int not null check (score between 0 and 100),
  grade text not null,
  criteria jsonb not null,
  strengths jsonb not null default '[]'::jsonb,
  weaknesses jsonb not null default '[]'::jsonb,
  killer_questions jsonb not null default '[]'::jsonb,
  summary text not null,
  created_at timestamptz not null default now()
);

create table public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  share_scores boolean not null default false,
  share_transcripts boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table public.room_questions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  area text not null,
  question text not null,
  created_at timestamptz not null default now()
);

create table public.live_gradings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  lecturer_id uuid not null references public.profiles (id) on delete cascade,
  notes jsonb not null default '{}'::jsonb,
  draft jsonb,
  final jsonb,
  created_at timestamptz not null default now()
);

create table public.usage_log (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  session_id uuid,
  kind text not null,
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cache_read_tokens int not null default 0,
  cache_write_tokens int not null default 0,
  created_at timestamptz not null default now()
);

create index on public.projects (owner_id);
create index on public.project_members (user_id);
create index on public.documents (project_id);
create index on public.coach_outputs (project_id, section);
create index on public.defense_sessions (user_id, started_at desc);
create index on public.defense_sessions (project_id);
create index on public.turns (session_id, idx);
create index on public.room_members (user_id);
create index on public.usage_log (user_id, created_at desc);

-- ───────────────────────── Helper functions ─────────────────────────
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_approved_lecturer()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'lecturer' and lecturer_status = 'approved'
  );
$$;

create or replace function public.is_project_member(p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects where id = p_project and owner_id = auth.uid())
      or exists (select 1 from public.project_members where project_id = p_project and user_id = auth.uid());
$$;

create or replace function public.is_room_lecturer(p_room uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rooms where id = p_room and lecturer_id = auth.uid());
$$;

create or replace function public.is_room_member(p_room uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.room_members where room_id = p_room and user_id = auth.uid());
$$;

create or replace function public.owns_session(p_session uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.defense_sessions where id = p_session and user_id = auth.uid());
$$;

-- A lecturer may see a project's analysis (not its documents) once the student has joined their room with it.
create or replace function public.lecturer_can_see_project(p_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.room_members rm join public.rooms r on r.id = rm.room_id
    where rm.project_id = p_project and r.lecturer_id = auth.uid()
  );
$$;

-- ───────────────────────── Triggers ─────────────────────────
-- Create a profile from the Google identity on first sign-in.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url_google)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users can edit their own profile, but never grant themselves admin, approval or Pro.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new; -- service role / SQL editor / admin
  end if;
  if new.is_pro is distinct from old.is_pro then
    raise exception 'is_pro can only be changed by an admin';
  end if;
  if new.role = 'admin' and old.role is distinct from 'admin' then
    raise exception 'admin role can only be granted by an admin';
  end if;
  if new.role is distinct from old.role and old.role is not null then
    raise exception 'role can only be changed by an admin after onboarding';
  end if;
  -- choosing "lecturer" at onboarding always starts as pending
  if new.role = 'lecturer' and old.role is null then
    new.lecturer_status := 'pending';
  elsif new.lecturer_status is distinct from old.lecturer_status then
    raise exception 'lecturer_status can only be changed by an admin';
  end if;
  return new;
end;
$$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- The project owner is always a member.
create or replace function public.add_owner_as_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.project_members (project_id, user_id, member_role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

create trigger add_owner_as_member
  after insert on public.projects
  for each row execute function public.add_owner_as_member();

-- ───────────────────────── RPCs ─────────────────────────
create or replace function public.join_room(p_code text, p_project uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_room uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into v_room from public.rooms where join_code = upper(trim(p_code));
  if v_room is null then raise exception 'room not found'; end if;
  if p_project is not null and not public.is_project_member(p_project) then
    raise exception 'not a member of that project';
  end if;
  insert into public.room_members (room_id, user_id, project_id)
  values (v_room, auth.uid(), p_project)
  on conflict (room_id, user_id) do update set project_id = coalesce(excluded.project_id, room_members.project_id);
  return v_room;
end;
$$;

create or replace function public.accept_project_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_inv public.project_invites;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into v_inv from public.project_invites where token = p_token and expires_at > now();
  if v_inv.id is null then raise exception 'invite not found or expired'; end if;
  insert into public.project_members (project_id, user_id, member_role)
  values (v_inv.project_id, auth.uid(), 'member') on conflict do nothing;
  update public.project_invites set accepted_by = auth.uid() where id = v_inv.id;
  return v_inv.project_id;
end;
$$;

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.institutions enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_invites enable row level security;
alter table public.documents enable row level security;
alter table public.coach_outputs enable row level security;
alter table public.rooms enable row level security;
alter table public.defense_sessions enable row level security;
alter table public.turns enable row level security;
alter table public.verdicts enable row level security;
alter table public.room_members enable row level security;
alter table public.room_questions enable row level security;
alter table public.live_gradings enable row level security;
alter table public.usage_log enable row level security;

-- institutions: readable by anyone signed in; admin-managed
create policy institutions_read on public.institutions for select to authenticated using (true);
create policy institutions_admin on public.institutions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- profiles
create policy profiles_self_read on public.profiles for select to authenticated using (
  id = auth.uid()
  or public.is_admin()
  or exists (  -- group mates
    select 1 from public.project_members a join public.project_members b on a.project_id = b.project_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
  or exists (  -- lecturer sees students in their rooms
    select 1 from public.room_members rm join public.rooms r on r.id = rm.room_id
    where r.lecturer_id = auth.uid() and rm.user_id = profiles.id
  )
);
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- projects
create policy projects_member_read on public.projects for select to authenticated
  using (public.is_project_member(id) or public.lecturer_can_see_project(id) or public.is_admin());
create policy projects_insert on public.projects for insert to authenticated with check (owner_id = auth.uid());
create policy projects_member_update on public.projects for update to authenticated using (public.is_project_member(id)) with check (public.is_project_member(id));
create policy projects_owner_delete on public.projects for delete to authenticated using (owner_id = auth.uid());

-- project_members
create policy pm_read on public.project_members for select to authenticated using (public.is_project_member(project_id));
create policy pm_owner_manage on public.project_members for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));
create policy pm_owner_update on public.project_members for update to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

-- project_invites
create policy invites_member on public.project_invites for all to authenticated
  using (public.is_project_member(project_id)) with check (public.is_project_member(project_id) and created_by = auth.uid());

-- documents: STRICTLY project members. No lecturer, no admin read of raw documents.
create policy documents_member on public.documents for all to authenticated
  using (public.is_project_member(project_id)) with check (public.is_project_member(project_id));

-- coach outputs
create policy coach_member on public.coach_outputs for all to authenticated
  using (public.is_project_member(project_id)) with check (public.is_project_member(project_id));

-- rooms
create policy rooms_read on public.rooms for select to authenticated
  using (lecturer_id = auth.uid() or public.is_room_member(id) or public.is_admin());
create policy rooms_insert on public.rooms for insert to authenticated
  with check (lecturer_id = auth.uid() and public.is_approved_lecturer());
create policy rooms_update on public.rooms for update to authenticated using (lecturer_id = auth.uid()) with check (lecturer_id = auth.uid());
create policy rooms_delete on public.rooms for delete to authenticated using (lecturer_id = auth.uid());

-- defense sessions: own only (lecturer/group views go through security-definer RPCs that honour consent)
create policy sessions_own on public.defense_sessions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_project_member(project_id));
create policy sessions_admin_read on public.defense_sessions for select to authenticated using (public.is_admin());

-- turns & verdicts follow session ownership
create policy turns_own on public.turns for all to authenticated using (public.owns_session(session_id)) with check (public.owns_session(session_id));
create policy verdicts_own on public.verdicts for all to authenticated using (public.owns_session(session_id)) with check (public.owns_session(session_id));

-- room members
create policy rm_self on public.room_members for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy rm_lecturer_read on public.room_members for select to authenticated using (public.is_room_lecturer(room_id));
create policy rm_lecturer_remove on public.room_members for delete to authenticated using (public.is_room_lecturer(room_id));

-- room questions
create policy rq_read on public.room_questions for select to authenticated using (public.is_room_lecturer(room_id) or public.is_room_member(room_id));
create policy rq_manage on public.room_questions for all to authenticated using (public.is_room_lecturer(room_id)) with check (public.is_room_lecturer(room_id));

-- live gradings
create policy lg_lecturer on public.live_gradings for all to authenticated
  using (lecturer_id = auth.uid()) with check (lecturer_id = auth.uid() and public.is_room_lecturer(room_id));

-- usage log: users read their own; writes only via service role (no insert policy)
create policy usage_own_read on public.usage_log for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 26214400,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
on conflict (id) do nothing;

-- Object path convention: {project_id}/{uuid}.{ext}
create policy "documents: members read" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_project_member(((storage.foldername(name))[1])::uuid));
create policy "documents: members upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.is_project_member(((storage.foldername(name))[1])::uuid));
create policy "documents: members delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.is_project_member(((storage.foldername(name))[1])::uuid));
