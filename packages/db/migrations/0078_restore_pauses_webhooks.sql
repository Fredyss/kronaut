SET LOCAL lock_timeout = '5s';

-- A backup can't say which webhook endpoints were deleted, or given a new secret, after it was made. So a restore pauses
-- them like agents (ADR-0111, ADR-0115): their events wait until an owner or admin confirms the endpoint.
ALTER TABLE webhook_endpoints ADD COLUMN paused_at timestamptz;

-- As before, and also for a table whose rows are deleted instead of revoked.
CREATE OR REPLACE FUNCTION trg_restore_pause_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE person uuid; confirmed boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.paused_at IS NOT NULL THEN
      RAISE EXCEPTION 'nothing starts paused' USING ERRCODE = 'KR001';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.paused_at IS NOT DISTINCT FROM OLD.paused_at THEN RETURN NEW; END IF;
  IF OLD.paused_at IS NULL THEN
    IF app_actor() <> 'cli' THEN
      RAISE EXCEPTION 'only a restore pauses' USING ERRCODE = 'KR006';
    END IF;
    RETURN NEW;
  END IF;
  person := app_actor_id('user');
  IF NEW.paused_at IS NOT NULL OR to_jsonb(OLD) ->> 'revoked_at' IS NOT NULL THEN
    RAISE EXCEPTION 'a restore pause can only be lifted, on something not revoked' USING ERRCODE = 'KR001';
  END IF;
  confirmed := person IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.memberships m
     WHERE m.workspace_id = NEW.workspace_id AND m.user_id = person AND m.role IN ('owner','admin')
       AND m.resource_scope = 'workspace');
  IF confirmed AND TG_TABLE_NAME = 'standing_approvals' THEN
    confirmed := public.standing_granter_qualifies(NEW.workspace_id, person, NEW.social_account_id);
    IF confirmed AND NOT public.standing_agent_live(NEW.workspace_id, NEW.grant_id) THEN
      RAISE EXCEPTION 'confirm the agent first' USING ERRCODE = 'KR001';
    END IF;
    IF confirmed AND NEW.window_end <= now() THEN
      RAISE EXCEPTION 'the window of this standing approval has ended' USING ERRCODE = 'KR001';
    END IF;
  END IF;
  IF NOT confirmed THEN
    RAISE EXCEPTION 'only an owner or admin confirms after a restore' USING ERRCODE = 'KR006';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_restore_pause_guard BEFORE INSERT OR UPDATE ON webhook_endpoints
  FOR EACH ROW EXECUTE FUNCTION trg_restore_pause_guard();

CREATE OR REPLACE FUNCTION sweep_due_webhook_deliveries(p_limit integer)
RETURNS TABLE (workspace_id uuid, delivery_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT d.workspace_id, d.id FROM webhook_deliveries d
   WHERE d.state IN ('pending','retry_wait','delivering') AND d.next_attempt_at <= now() AND NOT instance_paused()
     AND NOT EXISTS (SELECT 1 FROM webhook_endpoints e WHERE e.workspace_id = d.workspace_id AND e.id = d.endpoint_id
                        AND e.paused_at IS NOT NULL)
   ORDER BY d.next_attempt_at, d.workspace_id, d.id LIMIT least(greatest(p_limit, 0), 1000)
$$;

-- Only instance_mark_restored() calls this; the command line tool looks for it to tell whether a restored schema can.
-- One that is turned off pauses too, so turning it on is not enough. The lock waits for one that is still being made.
CREATE FUNCTION restore_pause_webhooks()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE paused integer;
BEGIN
  PERFORM set_config('app.actor', 'cli', true);
  LOCK TABLE webhook_endpoints IN EXCLUSIVE MODE;
  UPDATE webhook_endpoints SET paused_at = now() WHERE paused_at IS NULL;
  GET DIAGNOSTICS paused = ROW_COUNT;
  RETURN paused;
END $$;
REVOKE ALL ON FUNCTION restore_pause_webhooks() FROM PUBLIC;

CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer; paused jsonb; hooks integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine'
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  DELETE FROM sessions;
  links := restore_end_review_links();
  paused := restore_pause_access();
  hooks := restore_pause_webhooks();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored',
          jsonb_build_object('epoch', e, 'review_links_ended', links, 'webhooks_paused', hooks) || paused);
  RETURN e;
END $$;

-- A backup from before this migration was restored without the pause, so it starts here.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM instance_state WHERE paused_reason = 'restore_quarantine') THEN
    INSERT INTO security_events (kind, detail)
    VALUES ('instance.webhooks_paused', jsonb_build_object('webhooks_paused', restore_pause_webhooks()));
  END IF;
END $$;
