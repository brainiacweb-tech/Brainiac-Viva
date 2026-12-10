-- Harden SECURITY DEFINER functions (Supabase advisor lints 0028/0029).
-- 1. Policy helpers move to a `private` schema that PostgREST does not expose.
--    Existing policies keep working because they reference functions by OID.
-- 2. Trigger functions cannot be called by any API role.
-- 3. The two real RPCs (join_room, accept_project_invite) are callable by signed-in users only.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.is_admin() set schema private;
alter function public.is_approved_lecturer() set schema private;
alter function public.is_project_member(uuid) set schema private;
alter function public.is_room_lecturer(uuid) set schema private;
alter function public.is_room_member(uuid) set schema private;
alter function public.owns_session(uuid) set schema private;
alter function public.lecturer_can_see_project(uuid) set schema private;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- Bodies that called helpers by their old name
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or private.is_admin() then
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
  if new.role = 'lecturer' and old.role is null then
    new.lecturer_status := 'pending';
  elsif new.lecturer_status is distinct from old.lecturer_status then
    raise exception 'lecturer_status can only be changed by an admin';
  end if;
  return new;
end;
$$;

create or replace function public.join_room(p_code text, p_project uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_room uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into v_room from public.rooms where join_code = upper(trim(p_code));
  if v_room is null then raise exception 'room not found'; end if;
  if p_project is not null and not private.is_project_member(p_project) then
    raise exception 'not a member of that project';
  end if;
  insert into public.room_members (room_id, user_id, project_id)
  values (v_room, auth.uid(), p_project)
  on conflict (room_id, user_id) do update set project_id = coalesce(excluded.project_id, room_members.project_id);
  return v_room;
end;
$$;

-- Trigger functions: no API access at all (triggers still fire)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.add_owner_as_member() from public, anon, authenticated;

-- Real RPCs: signed-in users only
revoke execute on function public.join_room(text, uuid) from public, anon;
revoke execute on function public.accept_project_invite(text) from public, anon;
grant execute on function public.join_room(text, uuid) to authenticated;
grant execute on function public.accept_project_invite(text) to authenticated;

-- Stop a project member from reassigning ownership through an UPDATE
create or replace function public.lock_project_owner()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.owner_id is distinct from old.owner_id and auth.uid() is not null then
    raise exception 'owner_id cannot be changed';
  end if;
  return new;
end;
$$;
create trigger lock_project_owner before update on public.projects
  for each row execute function public.lock_project_owner();
revoke execute on function public.lock_project_owner() from public, anon, authenticated;
