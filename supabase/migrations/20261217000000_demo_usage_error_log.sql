-- Guest demo limits that hold across server instances, and an error log the admin can read.
-- Both tables are written only by the server (service role); no signed-in user can read or write them directly.

-- ── Demo usage: one row per day, hashed network address and kind ('start' or 'verdict'). ──
create table public.demo_usage (
  day date not null default (now() at time zone 'utc')::date,
  ip_hash text not null,
  kind text not null check (kind in ('start', 'verdict')),
  n integer not null default 0,
  primary key (day, ip_hash, kind)
);
alter table public.demo_usage enable row level security;
revoke all on public.demo_usage from anon, authenticated;

-- Counts one use and says whether it was allowed. Atomic, so parallel requests can't slip past the limit.
-- p_global caps all networks together for the day (0 = no global cap). Rows older than a week are cleared.
create or replace function public.demo_consume(p_ip_hash text, p_kind text, p_limit integer, p_global integer default 0)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_n integer;
  v_total integer;
begin
  if p_global > 0 then
    select coalesce(sum(n), 0) into v_total from public.demo_usage where day = v_day and kind = p_kind;
    if v_total >= p_global then return false; end if;
  end if;
  insert into public.demo_usage (day, ip_hash, kind, n) values (v_day, p_ip_hash, p_kind, 1)
  on conflict (day, ip_hash, kind) do update set n = public.demo_usage.n + 1
  returning n into v_n;
  if v_n > p_limit then
    update public.demo_usage set n = n - 1 where day = v_day and ip_hash = p_ip_hash and kind = p_kind;
    return false;
  end if;
  if random() < 0.02 then delete from public.demo_usage where day < v_day - 7; end if;
  return true;
end;
$$;
revoke execute on function public.demo_consume(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.demo_consume(text, text, integer, integer) to service_role;

-- ── Error log: unexpected server and browser errors, no document content. ──
create table public.error_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source text not null check (source in ('server', 'client')),
  path text,
  message text not null,
  digest text,
  user_id uuid references auth.users (id) on delete set null,
  user_agent text
);
create index error_log_created_idx on public.error_log (created_at desc);
create index error_log_user_id_idx on public.error_log (user_id);
alter table public.error_log enable row level security;
revoke all on public.error_log from anon, authenticated;
create policy error_log_admin_read on public.error_log for select to authenticated using ((select private.is_admin()));
grant select on public.error_log to authenticated;
