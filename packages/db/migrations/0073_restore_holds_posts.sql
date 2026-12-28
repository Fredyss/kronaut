SET LOCAL lock_timeout = '5s';

-- What a backup can't say about a destination: whether it went out after the backup was made (ADR-0020). The worker
-- never sends one that carries the mark; it blocks it for a person.
ALTER TABLE post_destinations ADD COLUMN restore_held boolean NOT NULL DEFAULT false;

CREATE FUNCTION trg_dest_restore_held() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE settled boolean := NEW.state <> OLD.state AND NEW.state IN ('draft','scheduled','canceled','published');
BEGIN
  IF NOT OLD.restore_held THEN
    IF app_actor() <> 'cli' THEN
      RAISE EXCEPTION 'only a release after a restore holds a destination' USING ERRCODE = 'KR006';
    END IF;
    RETURN NEW;
  END IF;
  IF settled AND app_actor() LIKE 'grant:%' THEN
    RAISE EXCEPTION 'only a person settles a destination that a restore holds' USING ERRCODE = 'KR006';
  END IF;
  IF NOT settled AND NOT NEW.restore_held THEN
    RAISE EXCEPTION 'a destination stays held until it is settled' USING ERRCODE = 'KR006';
  END IF;
  NEW.restore_held := NOT settled;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_dest_restore_held BEFORE UPDATE OF state, restore_held ON post_destinations
  FOR EACH ROW WHEN (OLD.restore_held OR NEW.restore_held)
  EXECUTE FUNCTION trg_dest_restore_held();

-- Whether a destination may have gone out after the backup was made: marked, or about to be by the release.
CREATE FUNCTION restore_in_doubt(held boolean, st text, due timestamptz) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT held OR ((st IN ('publishing','verifying') OR (st IN ('scheduled','retry_wait') AND due <= now()))
    AND EXISTS (SELECT 1 FROM public.instance_state i
                 WHERE i.publishing_paused AND i.paused_reason IN ('restore_quarantine','instance_id_mismatch')))
$$;

-- A copy made during an operator's pause is a copy all the same, so its new id replaces that reason.
CREATE OR REPLACE FUNCTION instance_fence(p_instance_id uuid)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE s instance_state;
BEGIN
  INSERT INTO instance_state (instance_id) VALUES (p_instance_id) ON CONFLICT (singleton) DO NOTHING;
  SELECT * INTO s FROM instance_state FOR UPDATE;
  IF s.instance_id <> p_instance_id AND (NOT s.publishing_paused OR s.paused_reason = 'operator') THEN
    UPDATE instance_state SET publishing_paused = true, paused_reason = 'instance_id_mismatch';
    INSERT INTO security_events (kind, detail) VALUES ('instance.fenced', jsonb_build_object('epoch', s.restore_epoch));
    RETURN true;
  END IF;
  RETURN s.publishing_paused;
END $$;

-- Only instance_release() calls this; the command line tool looks for it to tell whether a schema can hold posts back.
CREATE FUNCTION restore_hold_posts()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE held integer;
BEGIN
  PERFORM set_config('app.actor', 'cli', true);
  UPDATE post_destinations SET restore_held = true
   WHERE NOT restore_held
     AND (state IN ('publishing','verifying') OR (state = 'blocked' AND state_reason = 'restore_quarantine')
       OR (state IN ('scheduled','retry_wait') AND run_at <= now()));
  GET DIAGNOSTICS held = ROW_COUNT;
  RETURN held;
END $$;
REVOKE ALL ON FUNCTION restore_hold_posts() FROM PUBLIC;

-- Nothing is sent while publishing is paused, so what is in flight or past due here is what the backup held. The sweep
-- that blocks past-due destinations runs once a minute and may not have come by yet. A new id means a copy, also when
-- the instance never started under it.
CREATE OR REPLACE FUNCTION instance_release(p_instance_id uuid)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE why text; known uuid; held integer := 0;
BEGIN
  IF p_instance_id IS NULL THEN RAISE EXCEPTION 'instance id required' USING ERRCODE = '22004'; END IF;
  SELECT paused_reason, instance_id INTO why, known FROM instance_state FOR UPDATE;
  IF why IN ('restore_quarantine','instance_id_mismatch') OR known <> p_instance_id THEN held := restore_hold_posts(); END IF;
  UPDATE instance_state SET instance_id = p_instance_id, publishing_paused = false, paused_reason = NULL;
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.released', jsonb_build_object('destinations_held', held));
END $$;
