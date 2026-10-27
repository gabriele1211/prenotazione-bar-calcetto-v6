-- Applicare solo dopo approvazione e backup.
ALTER TABLE public.impostazioni_prenotazioni
ADD COLUMN IF NOT EXISTS orario_invernale_attivo boolean NOT NULL DEFAULT false;

-- Sostituisce la funzione di prenotazione esistente mantenendone il corpo:
-- inserire nel corpo di public.crea_prenotazione_v4_1, prima dell’INSERT:
-- IF coalesce(v_settings.orario_invernale_attivo,false) AND p_ora_inizio >= time '18:00' THEN
--   RAISE EXCEPTION 'ORARIO_INVERNALE_CHIUSO';
-- END IF;
-- NON eseguire il solo ALTER come soluzione completa: il blocco lato DB è obbligatorio.
