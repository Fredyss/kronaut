SET LOCAL lock_timeout = '5s';

-- How far the look at a workspace's stored files has come (PRD-020). next_key is set while one is under way.
CREATE TABLE media_checks (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces ON DELETE CASCADE,
  checked_at timestamptz,
  next_key text
);

ALTER TABLE media_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON media_checks
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());
GRANT SELECT, INSERT, UPDATE ON media_checks TO kronaut_app;

-- A restore can bring another media folder, so every look starts from the first file again.
CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer; paused jsonb; hooks integer; resends integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine'
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  UPDATE workspaces SET deletion_requested_at = now() WHERE deletion_requested_at IS NOT NULL;
  DELETE FROM sessions;
  DELETE FROM media_checks;
  links := restore_end_review_links();
  paused := restore_pause_access();
  hooks := restore_pause_webhooks();
  resends := restore_end_resends();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored',
          jsonb_build_object('epoch', e, 'review_links_ended', links, 'webhooks_paused', hooks,
                             'resends_ended', resends) || paused);
  RETURN e;
END $$;
