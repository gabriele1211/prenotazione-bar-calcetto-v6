-- V6.5.12 — periodi di chiusura estiva/natalizia/pasquale/generica.
-- Additivo: conserva prenotazioni, impostazioni e chiusura estiva già configurata.
begin;

alter table public.impostazioni_prenotazioni
  add column if not exists chiusura_natalizia_dal date,
  add column if not exists chiusura_natalizia_al date,
  add column if not exists messaggio_chiusura_natalizia text,
  add column if not exists chiusura_pasquale_dal date,
  add column if not exists chiusura_pasquale_al date,
  add column if not exists messaggio_chiusura_pasquale text,
  add column if not exists chiusura_generica_dal date,
  add column if not exists chiusura_generica_al date,
  add column if not exists messaggio_chiusura_generica text;

create or replace function public.blocca_prenotazione_periodo_chiusura()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.impostazioni_prenotazioni%rowtype;
begin
  select * into v_settings
  from public.impostazioni_prenotazioni
  where id = 1;

  if not found then return new; end if;

  if v_settings.chiusura_natalizia_dal is not null
     and v_settings.chiusura_natalizia_al is not null
     and new.data between v_settings.chiusura_natalizia_dal and v_settings.chiusura_natalizia_al then
    raise exception 'CHIUSURA_NATALIZIA';
  end if;
  if v_settings.chiusura_pasquale_dal is not null
     and v_settings.chiusura_pasquale_al is not null
     and new.data between v_settings.chiusura_pasquale_dal and v_settings.chiusura_pasquale_al then
    raise exception 'CHIUSURA_PASQUALE';
  end if;
  if v_settings.chiusura_dal is not null
     and v_settings.chiusura_al is not null
     and new.data between v_settings.chiusura_dal and v_settings.chiusura_al then
    raise exception 'CHIUSURA_ESTIVA';
  end if;
  if v_settings.chiusura_generica_dal is not null
     and v_settings.chiusura_generica_al is not null
     and new.data between v_settings.chiusura_generica_dal and v_settings.chiusura_generica_al then
    raise exception 'CHIUSURA_GENERICA';
  end if;
  return new;
end;
$$;

revoke all on function public.blocca_prenotazione_periodo_chiusura() from public, anon, authenticated;

drop trigger if exists chiusura_periodi_prenotazioni on public.prenotazioni;
create trigger chiusura_periodi_prenotazioni
before insert on public.prenotazioni
for each row execute function public.blocca_prenotazione_periodo_chiusura();

drop trigger if exists chiusura_periodi_bar_prenotazioni on public.bar_prenotazioni;
create trigger chiusura_periodi_bar_prenotazioni
before insert on public.bar_prenotazioni
for each row execute function public.blocca_prenotazione_periodo_chiusura();

notify pgrst, 'reload schema';
commit;
