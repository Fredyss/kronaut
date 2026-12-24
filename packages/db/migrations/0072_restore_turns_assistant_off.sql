SET LOCAL lock_timeout = '5s';

-- A backup can't know that a workspace turned the assistant off after it was made, so every restore turns it off. A
-- trigger, because instance_mark_restored() raises restore_epoch for an import and for restore-complete alike. The lock
-- waits for an opt-in that is still being written, so that one ends too.
CREATE FUNCTION trg_restore_turns_assistant_off()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  LOCK TABLE public.assistant_settings IN EXCLUSIVE MODE;
  DELETE FROM public.assistant_settings;
  RETURN NULL;
END $$;

REVOKE ALL ON FUNCTION trg_restore_turns_assistant_off() FROM PUBLIC;

CREATE TRIGGER restore_turns_assistant_off AFTER UPDATE OF restore_epoch ON instance_state
  FOR EACH ROW WHEN (NEW.restore_epoch <> OLD.restore_epoch)
  EXECUTE FUNCTION trg_restore_turns_assistant_off();

-- A backup from before this migration is restored without the trigger. Nothing could be sent before this version, so
-- every workspace is asked once more.
DELETE FROM assistant_settings;
