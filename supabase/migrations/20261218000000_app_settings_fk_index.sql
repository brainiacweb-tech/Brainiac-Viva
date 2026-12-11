-- Supabase performance advisor: app_settings.updated_by is a foreign key without a covering index.
create index if not exists app_settings_updated_by_idx on public.app_settings (updated_by);
