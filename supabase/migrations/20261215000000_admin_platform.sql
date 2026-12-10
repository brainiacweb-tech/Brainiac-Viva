-- Admin platform: platform settings, an audit log of admin actions, announcements, and user suspensions.

-- Platform settings (feature switches and limits), one row per key. Admin only.
create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
alter table public.app_settings enable row level security;
create policy app_settings_admin on public.app_settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select, insert, update, delete on public.app_settings to authenticated;

insert into public.app_settings (key, value) values
  ('maintenance_mode', 'false'),
  ('maintenance_message', '"Brainiac Viva is getting an upgrade. We''ll be back shortly."'),
  ('ai_enabled', 'true'),
  ('demo_enabled', 'true'),
  ('lecturer_signups', 'true'),
  ('free_defenses', '1'),
  ('cap_multiplier', '1')
on conflict (key) do nothing;

-- Audit log of admin actions. Written by the server with the service role; admins can read it.
create table public.admin_audit (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_audit enable row level security;
create policy admin_audit_read on public.admin_audit for select to authenticated using ((select private.is_admin()));
grant select on public.admin_audit to authenticated;
create index admin_audit_created_idx on public.admin_audit (created_at desc);
create index admin_audit_actor_idx on public.admin_audit (actor_id);

-- Announcements shown as a banner in the app. Everyone signed in reads the live ones; admins manage them.
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  body text not null default '' check (char_length(body) <= 600),
  tone text not null default 'info' check (tone in ('info', 'success', 'warning')),
  audience text not null default 'all' check (audience in ('all', 'students', 'lecturers')),
  active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
create policy announcements_read on public.announcements for select to authenticated
  using (active and starts_at <= now() and (ends_at is null or ends_at > now()) or (select private.is_admin()));
create policy announcements_admin on public.announcements for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
grant select, insert, update, delete on public.announcements to authenticated;
create index announcements_created_by_idx on public.announcements (created_by);

-- Suspensions.
alter table public.profiles add column suspended_at timestamptz, add column suspended_reason text;

create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or private.is_admin() then
    return new; -- service role / SQL editor / admin
  end if;
  if new.is_pro is distinct from old.is_pro then
    raise exception 'is_pro can only be changed by an admin';
  end if;
  if new.suspended_at is distinct from old.suspended_at or new.suspended_reason is distinct from old.suspended_reason then
    raise exception 'suspensions can only be changed by an admin';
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
