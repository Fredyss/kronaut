SET LOCAL lock_timeout = '5s';

-- ADR-0129: the result of a cover that the network takes only once the video is live. One row for each destination.
CREATE TABLE destination_covers (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  destination_id uuid NOT NULL,
  -- The send of the video. Null when a person marked it as published and Kronaut never found it.
  send_id uuid,
  sent_at timestamptz NOT NULL,
  state text NOT NULL CHECK (state IN ('waiting','set','not_set','unclear','stopped')),
  -- Why it ended without being set.
  reason text CHECK (reason IN ('time_up','tries_used','not_allowed','picture_refused','video_failed','video_rejected',
    'video_gone','file_changed','video_unknown','workspace_closed','right_ended','restored','person','post_deleted')),
  -- What the last try ran into.
  waits_for text CHECK (waits_for IN ('processing','network','quota','unclear','channel','app')),
  -- An answer left open whether it was set.
  doubt boolean NOT NULL DEFAULT false,
  tries smallint NOT NULL DEFAULT 0 CHECK (tries BETWEEN 0 AND 10),
  next_at timestamptz NOT NULL DEFAULT now(),
  -- The try under way, and how the cover ends if that one doesn't set it.
  try_id uuid, try_at timestamptz, ends_as text,
  told_at timestamptz, settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, destination_id),
  FOREIGN KEY (workspace_id, destination_id) REFERENCES post_destinations (workspace_id, id) ON DELETE CASCADE,
  CONSTRAINT ck_cover_reason CHECK ((state IN ('not_set','unclear','stopped')) = (reason IS NOT NULL)),
  CONSTRAINT ck_cover_settled CHECK ((state = 'waiting') = (settled_at IS NULL)),
  CONSTRAINT ck_cover_try CHECK ((try_id IS NULL) = (try_at IS NULL) AND (state = 'waiting' OR try_id IS NULL)),
  CONSTRAINT ck_cover_ends CHECK (ends_as IS NULL OR try_id IS NOT NULL)
);

CREATE INDEX ix_destination_covers_open ON destination_covers (next_at)
  WHERE state = 'waiting' OR (state IN ('not_set','unclear') AND told_at IS NULL);

ALTER TABLE destination_covers ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON destination_covers USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

CREATE TRIGGER trg_destination_covers_updated BEFORE UPDATE ON destination_covers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- The app ends a cover. Only the broker counts the tries and says that one started or was unclear.
GRANT SELECT, INSERT, UPDATE (state, reason, ends_as, try_id, try_at, told_at, settled_at) ON destination_covers
  TO kronaut_app;

GRANT SELECT, INSERT, UPDATE (send_id, sent_at, state, reason, waits_for, doubt, tries, next_at, try_id, try_at, ends_as,
  told_at, settled_at) ON destination_covers TO kronaut_broker;

-- A cover the app makes has ended already: it is of a video that was never found. Only the broker lets one wait.
CREATE POLICY app_makes_ended ON destination_covers AS RESTRICTIVE FOR INSERT TO kronaut_app
  WITH CHECK (state <> 'waiting');

-- An ended cover stays as it is until the video is sent once more, which only the broker can record.
CREATE FUNCTION trg_cover_stays_ended() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'the cover has ended' USING ERRCODE = 'KR001';
END $$;

CREATE TRIGGER trg_cover_stays_ended BEFORE UPDATE OF state ON destination_covers
  FOR EACH ROW WHEN (OLD.state <> 'waiting' AND NEW.state <> OLD.state AND NEW.send_id IS NOT DISTINCT FROM OLD.send_id)
  EXECUTE FUNCTION trg_cover_stays_ended();

-- All that wait, not only the due ones: whoever scheduled the post may have lost the right to.
CREATE FUNCTION sweep_open_covers(p_limit integer)
RETURNS TABLE (workspace_id uuid, destination_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT c.workspace_id, c.destination_id FROM destination_covers c
   WHERE (c.state = 'waiting' OR (c.state IN ('not_set','unclear') AND c.told_at IS NULL)) AND NOT instance_paused()
   ORDER BY c.next_at, c.workspace_id, c.destination_id LIMIT least(greatest(p_limit, 0), 1000)
$$;

REVOKE ALL ON FUNCTION sweep_open_covers(integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION sweep_open_covers(integer) TO kronaut_app;

-- A video found only after a restore was sent before it, and the backup doesn't know what became of its cover.
ALTER TABLE instance_state ADD COLUMN restored_at timestamptz;

UPDATE instance_state SET restored_at = now() WHERE paused_reason IN ('restore_quarantine', 'instance_id_mismatch');

CREATE FUNCTION restore_end_covers()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE n integer;
BEGIN
  UPDATE destination_covers
     SET state = 'unclear', reason = 'restored', doubt = true, try_id = NULL, try_at = NULL, ends_as = NULL,
         settled_at = now()
   WHERE state = 'waiting';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

REVOKE ALL ON FUNCTION restore_end_covers() FROM PUBLIC;

CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer; paused jsonb; hooks integer; resends integer; covers integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine', restored_at = now()
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  UPDATE workspaces SET deletion_requested_at = now() WHERE deletion_requested_at IS NOT NULL;
  DELETE FROM sessions;
  links := restore_end_review_links();
  paused := restore_pause_access();
  hooks := restore_pause_webhooks();
  resends := restore_end_resends();
  covers := restore_end_covers();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored',
          jsonb_build_object('epoch', e, 'review_links_ended', links, 'webhooks_paused', hooks,
                             'resends_ended', resends, 'covers_ended', covers) || paused);
  RETURN e;
END $$;
