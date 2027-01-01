SET LOCAL lock_timeout = '5s';

-- Whether a workspace has the originals of its published videos deleted, and after how many days (ADR-0123).
CREATE TABLE workspace_media_settings (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces ON DELETE CASCADE,
  clear_after_days smallint CHECK (clear_after_days BETWEEN 1 AND 365),
  changed_at timestamptz NOT NULL DEFAULT now(),
  paused_at timestamptz,
  visited_at timestamptz NOT NULL DEFAULT now(),
  CHECK (paused_at IS NULL OR clear_after_days IS NOT NULL)
);

ALTER TABLE workspace_media_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON workspace_media_settings
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());
GRANT SELECT, INSERT, UPDATE ON workspace_media_settings TO kronaut_app;

-- free_since: since when nothing needs the original any more. original_removed_at: when the file of a cleared video
-- was deleted; without it the deletion has only begun.
ALTER TABLE media_assets
  ADD COLUMN kept_at timestamptz,
  ADD COLUMN free_since timestamptz,
  ADD COLUMN original_removed_at timestamptz;

-- A backup doesn't know what was kept or switched off after it, so clearing waits for a person. A deletion that had only
-- begun isn't finished either, because an upload can be newer than the backup.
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
  UPDATE workspace_media_settings SET paused_at = coalesce(paused_at, now()) WHERE clear_after_days IS NOT NULL;
  UPDATE media_assets SET original_removed_at = now()
   WHERE original_purged_at IS NOT NULL AND original_removed_at IS NULL;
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
