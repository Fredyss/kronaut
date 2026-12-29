SET LOCAL lock_timeout = '5s';

-- A backup can't say which feed items were posted after it was made (ADR-0020). Until its first full check after the
-- release, a feed that posts by itself keeps what it finds as drafts. An item that waited for approval in the backup may
-- have gone out too, so its approval no longer schedules it; a person does.
ALTER TABLE rss_feeds ADD COLUMN restore_held boolean NOT NULL DEFAULT false;

-- Only instance_release() calls this; the command line tool looks for it to tell whether a schema can hold feeds back.
CREATE FUNCTION restore_hold_feeds()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE held integer;
BEGIN
  UPDATE rss_feeds SET restore_held = true WHERE NOT restore_held;
  GET DIAGNOSTICS held = ROW_COUNT;
  UPDATE rss_items SET outcome = 'drafted' WHERE outcome = 'requested';
  RETURN held;
END $$;
REVOKE ALL ON FUNCTION restore_hold_feeds() FROM PUBLIC;

CREATE OR REPLACE FUNCTION instance_release(p_instance_id uuid)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE why text; known uuid; held integer := 0; feeds integer := 0;
BEGIN
  IF p_instance_id IS NULL THEN RAISE EXCEPTION 'instance id required' USING ERRCODE = '22004'; END IF;
  SELECT paused_reason, instance_id INTO why, known FROM instance_state FOR UPDATE;
  IF why IN ('restore_quarantine','instance_id_mismatch') OR known <> p_instance_id THEN
    held := restore_hold_posts();
    feeds := restore_hold_feeds();
  END IF;
  -- Nothing was checked during the pause, so it doesn't count as time a feed has been failing.
  UPDATE rss_feeds SET failing_since = NULL, last_error = NULL WHERE state = 'active' AND failing_since IS NOT NULL;
  UPDATE instance_state SET instance_id = p_instance_id, publishing_paused = false, paused_reason = NULL;
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.released', jsonb_build_object('destinations_held', held, 'feeds_held', feeds));
END $$;
