-- V6.5.11 — Controllo stato/dimensione database dal solo pannello gestore.
-- Eseguire una volta nel SQL Editor del progetto Supabase.
create or replace function public.gestore_supabase_stato()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select jsonb_build_object(
    'database_size_bytes', pg_database_size(current_database()),
    'checked_at', now()
  )
  where auth.uid() is not null;
$$;

revoke all on function public.gestore_supabase_stato() from public, anon;
grant execute on function public.gestore_supabase_stato() to authenticated;
