-- Newer Supabase projects do not auto-grant new tables to the API roles.
-- Signed-in users get table privileges; Row Level Security decides which rows.
-- `anon` gets nothing: every page that reads data requires sign-in (the guest demo runs server-side).

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- usage_log is written by the server (service role) only
revoke insert, update, delete on public.usage_log from authenticated;
-- institutions writes are allowed at the table level but RLS restricts them to admins

alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
