SET LOCAL lock_timeout = '5s';

-- A backup can't know which links were revoked after it was made, so a restore ends all of them. Only
-- instance_mark_restored() calls this; restore-complete looks for it to tell whether a restored schema can.
-- The links' guard asks who acts, and the import runs without an actor. The lock waits for a link that is still being
-- made and for a reviewer who holds one, so those end too. set_config, because only a superuser may put a custom
-- setting in a function's header.
CREATE FUNCTION restore_end_review_links()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE ended integer;
BEGIN
  PERFORM set_config('app.actor', 'cli', true);
  LOCK TABLE review_links IN EXCLUSIVE MODE;
  UPDATE review_links SET revoked_at = now() WHERE revoked_at IS NULL;
  GET DIAGNOSTICS ended = ROW_COUNT;
  DELETE FROM review_sessions;
  RETURN ended;
END $$;

REVOKE ALL ON FUNCTION restore_end_review_links() FROM PUBLIC;

-- The lock comes first: it waits for a sign-in that is still being written, so that session ends too.
CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine'
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  DELETE FROM sessions;
  links := restore_end_review_links();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored', jsonb_build_object('epoch', e, 'review_links_ended', links));
  RETURN e;
END $$;
