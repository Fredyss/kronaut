-- Restoring one backup twice gives the same restore_epoch, so an epoch alone can't tell the two restores apart.
ALTER TABLE instance_state ADD COLUMN restore_id uuid;
UPDATE instance_state SET restore_id = uuidv7() WHERE restore_epoch > 0;

CREATE FUNCTION instance_state_restore_id()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  NEW.restore_id := uuidv7();
  RETURN NEW;
END $$;

CREATE TRIGGER trg_instance_state_restore_id BEFORE UPDATE ON instance_state
FOR EACH ROW WHEN (NEW.restore_epoch <> OLD.restore_epoch) EXECUTE FUNCTION instance_state_restore_id();
