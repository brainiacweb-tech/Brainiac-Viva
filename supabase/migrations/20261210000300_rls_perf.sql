-- Performance (Supabase advisor 0003 + 0001):
-- wrap auth.uid() in a scalar subquery so it is evaluated once per statement, not once per row,
-- and index foreign keys used in joins and cascades.

alter policy profiles_self_read on public.profiles using (
  id = (select auth.uid())
  or private.is_admin()
  or exists (
    select 1 from public.project_members a join public.project_members b on a.project_id = b.project_id
    where a.user_id = (select auth.uid()) and b.user_id = profiles.id
  )
  or exists (
    select 1 from public.room_members rm join public.rooms r on r.id = rm.room_id
    where r.lecturer_id = (select auth.uid()) and rm.user_id = profiles.id
  )
);
alter policy profiles_self_update on public.profiles
  using (id = (select auth.uid()) or private.is_admin())
  with check (id = (select auth.uid()) or private.is_admin());

alter policy projects_insert on public.projects with check (owner_id = (select auth.uid()));
alter policy projects_owner_delete on public.projects using (owner_id = (select auth.uid()));

alter policy pm_owner_manage on public.project_members
  using (user_id = (select auth.uid()) or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));
alter policy pm_owner_update on public.project_members
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));

alter policy invites_member on public.project_invites
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id) and created_by = (select auth.uid()));

alter policy rooms_read on public.rooms using (lecturer_id = (select auth.uid()) or private.is_room_member(id) or private.is_admin());
alter policy rooms_insert on public.rooms with check (lecturer_id = (select auth.uid()) and private.is_approved_lecturer());
alter policy rooms_update on public.rooms using (lecturer_id = (select auth.uid())) with check (lecturer_id = (select auth.uid()));
alter policy rooms_delete on public.rooms using (lecturer_id = (select auth.uid()));

alter policy sessions_own on public.defense_sessions
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.is_project_member(project_id));

alter policy rm_self on public.room_members using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter policy lg_lecturer on public.live_gradings
  using (lecturer_id = (select auth.uid()))
  with check (lecturer_id = (select auth.uid()) and private.is_room_lecturer(room_id));

alter policy usage_own_read on public.usage_log using (user_id = (select auth.uid()) or private.is_admin());

create index if not exists coach_outputs_created_by_idx on public.coach_outputs (created_by);
create index if not exists defense_sessions_room_id_idx on public.defense_sessions (room_id);
create index if not exists live_gradings_lecturer_id_idx on public.live_gradings (lecturer_id);
create index if not exists live_gradings_project_id_idx on public.live_gradings (project_id);
create index if not exists live_gradings_room_id_idx on public.live_gradings (room_id);
create index if not exists profiles_institution_id_idx on public.profiles (institution_id);
create index if not exists project_invites_accepted_by_idx on public.project_invites (accepted_by);
create index if not exists project_invites_created_by_idx on public.project_invites (created_by);
create index if not exists project_invites_project_id_idx on public.project_invites (project_id);
create index if not exists room_members_project_id_idx on public.room_members (project_id);
create index if not exists room_questions_room_id_idx on public.room_questions (room_id);
create index if not exists rooms_lecturer_id_idx on public.rooms (lecturer_id);
create index if not exists turns_addressed_to_idx on public.turns (addressed_to);
