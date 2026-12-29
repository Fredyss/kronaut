SET LOCAL lock_timeout = '5s';

-- The instance id a copy was last marked as restored for (ADR-0116). Empty while the database belongs to the id it runs
-- under.
ALTER TABLE instance_state ADD COLUMN marked_instance_id uuid;

-- Does to a database under another id what a restore does, once per change of id, and says whether it did.
-- instance_mark_restored() locks the sessions before the state, so this does too.
CREATE FUNCTION instance_mark_copy(p_instance_id uuid)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE s instance_state;
BEGIN
  SELECT * INTO s FROM instance_state;
  IF s.instance_id = p_instance_id OR s.marked_instance_id = p_instance_id OR s.instance_id IS NULL THEN RETURN false; END IF;
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  SELECT * INTO s FROM instance_state FOR UPDATE;
  IF s.instance_id = p_instance_id OR s.marked_instance_id = p_instance_id THEN RETURN false; END IF;
  PERFORM instance_mark_restored();
  UPDATE instance_state SET marked_instance_id = p_instance_id, paused_reason = 'instance_id_mismatch';
  INSERT INTO security_events (kind, detail) VALUES ('instance.fenced', jsonb_build_object('epoch', s.restore_epoch));
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION instance_mark_copy(uuid) FROM PUBLIC;

CREATE OR REPLACE FUNCTION instance_fence(p_instance_id uuid)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE paused boolean;
BEGIN
  INSERT INTO instance_state (instance_id) VALUES (p_instance_id) ON CONFLICT (singleton) DO NOTHING;
  IF NOT instance_mark_copy(p_instance_id) THEN
    UPDATE instance_state SET marked_instance_id = NULL
     WHERE instance_id = p_instance_id AND marked_instance_id IS NOT NULL;
  END IF;
  SELECT publishing_paused INTO paused FROM instance_state;
  RETURN paused;
END $$;

-- Zone rules that changed since the backup move a post by a day at most, so one due within a day may have gone out at
-- the other time. The recompute at every worker start stamps the posts whose time stays; this holds what it hasn't seen.
-- Making them due lets the worker block them at once, so that a person can send them again.
CREATE FUNCTION restore_hold_moved_posts(p_tzdb text)
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE held integer;
BEGIN
  PERFORM set_config('app.actor', 'cli', true);
  UPDATE post_destinations SET restore_held = true, run_at = now(), version = version + 1
   WHERE NOT restore_held AND state = 'scheduled' AND published_at IS NULL AND scheduled_tz IS NOT NULL
     AND tzdb_version IS DISTINCT FROM p_tzdb AND run_at <= now() + interval '1 day';
  GET DIAGNOSTICS held = ROW_COUNT;
  RETURN held;
END $$;
REVOKE ALL ON FUNCTION restore_hold_moved_posts(text) FROM PUBLIC;

-- Says whether it released: on a copy that isn't marked yet it marks and stops there, so that people can confirm first.
DROP FUNCTION instance_release(uuid);
CREATE FUNCTION instance_release(p_instance_id uuid, p_tzdb text)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE s instance_state; why text; known uuid; held integer := 0; feeds integer := 0;
BEGIN
  IF p_instance_id IS NULL THEN RAISE EXCEPTION 'instance id required' USING ERRCODE = '22004'; END IF;
  IF instance_mark_copy(p_instance_id) THEN RETURN false; END IF;
  SELECT * INTO s FROM instance_state FOR UPDATE;
  why := s.paused_reason;
  known := s.instance_id;
  IF p_instance_id <> known AND s.marked_instance_id IS DISTINCT FROM p_instance_id THEN
    RAISE EXCEPTION 'another instance id started on this database meanwhile' USING ERRCODE = '40001';
  END IF;
  IF why IN ('restore_quarantine','instance_id_mismatch') OR known <> p_instance_id THEN
    held := restore_hold_posts() + restore_hold_moved_posts(p_tzdb);
    feeds := restore_hold_feeds();
  END IF;
  -- Nothing was checked during the pause, so it doesn't count as time a feed has been failing.
  UPDATE rss_feeds SET failing_since = NULL, last_error = NULL WHERE state = 'active' AND failing_since IS NOT NULL;
  UPDATE instance_state SET instance_id = p_instance_id, publishing_paused = false, paused_reason = NULL,
         marked_instance_id = NULL;
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.released', jsonb_build_object('destinations_held', held, 'feeds_held', feeds));
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION instance_release(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION instance_release(uuid, text) TO kronaut_operator;
