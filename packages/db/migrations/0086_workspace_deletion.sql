SET LOCAL lock_timeout = '5s';

ALTER TABLE workspaces ADD COLUMN deletion_audit_rows bigint NOT NULL DEFAULT 0
  CONSTRAINT ck_workspaces_deletion_audit_rows CHECK (deletion_audit_rows >= 0);
ALTER TABLE instance_state ADD COLUMN deletion_log_id uuid;

CREATE INDEX ix_ws_deletion ON workspaces (deletion_requested_at) WHERE deletion_requested_at IS NOT NULL;

-- Only delete_workspace removes a workspace, and it keeps the 7 days (ADR-0107).
REVOKE DELETE ON workspaces FROM kronaut_app;

-- clock_timestamp(), not now(): an undo that waited for the row lock past the 7 days is too late.
-- Only the table's owner may move a set date: a restore starts the 7 days again through instance_mark_restored.
CREATE FUNCTION trg_workspace_deletion_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.deletion_requested_at IS NOT DISTINCT FROM OLD.deletion_requested_at THEN RETURN NEW; END IF;
  IF NEW.deletion_requested_at IS NULL THEN
    IF clock_timestamp() >= OLD.deletion_requested_at + interval '168 hours' THEN
      RAISE EXCEPTION 'the 7 days to undo this deletion are over' USING ERRCODE = 'KR001';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.memberships m WHERE m.workspace_id = OLD.id AND m.role = 'owner') THEN
      RAISE EXCEPTION 'a workspace without an owner cannot be opened again' USING ERRCODE = 'KR001';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.deletion_requested_at <> now() THEN
    RAISE EXCEPTION 'a deletion is requested now, never at another time' USING ERRCODE = 'KR005';
  END IF;
  IF OLD.deletion_requested_at IS NOT NULL
     AND current_user <> (SELECT pg_get_userbyid(c.relowner) FROM pg_catalog.pg_class c WHERE c.oid = TG_RELID) THEN
    RAISE EXCEPTION 'this deletion is already requested' USING ERRCODE = 'KR001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_workspace_deletion_guard BEFORE UPDATE OF deletion_requested_at ON workspaces
  FOR EACH ROW EXECUTE FUNCTION trg_workspace_deletion_guard();

-- Locks the workspace and returns when its deletion was requested; raises while it may not be removed yet.
CREATE FUNCTION lock_deletable_workspace(p_workspace uuid) RETURNS timestamptz LANGUAGE plpgsql AS $$
DECLARE requested timestamptz;
BEGIN
  SELECT w.deletion_requested_at INTO requested FROM public.workspaces w WHERE w.id = p_workspace FOR UPDATE;
  IF requested IS NULL OR clock_timestamp() < requested + interval '168 hours' THEN
    RAISE EXCEPTION 'the grace period of this workspace is not over' USING ERRCODE = 'KR001';
  END IF;
  IF public.instance_paused() THEN
    RAISE EXCEPTION 'nothing is deleted while publishing is paused' USING ERRCODE = 'KR001';
  END IF;
  RETURN requested;
END $$;

CREATE FUNCTION auth_user_closed_workspaces(p_user uuid)
RETURNS TABLE (workspace_id uuid, name text, deletion_requested_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF p_user IS NULL OR p_user IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'only the acting user can list their closed workspaces' USING ERRCODE = 'KR006';
  END IF;
  RETURN QUERY
  SELECT w.id, w.name, w.deletion_requested_at FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
   WHERE m.user_id = p_user AND m.role = 'owner' AND w.deletion_requested_at IS NOT NULL;
END $$;

CREATE FUNCTION sweep_deletable_workspaces(p_limit integer)
RETURNS TABLE (workspace_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT w.id FROM workspaces w
   WHERE w.deletion_requested_at <= now() - interval '168 hours' AND NOT instance_paused()
   ORDER BY w.deletion_requested_at, w.id LIMIT least(greatest(p_limit, 0), 1000)
$$;

CREATE FUNCTION list_pending_deletions()
RETURNS TABLE (workspace_id uuid, deletion_requested_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT w.id, w.deletion_requested_at FROM workspaces w
   WHERE w.deletion_requested_at IS NOT NULL ORDER BY w.deletion_requested_at, w.id
$$;

CREATE FUNCTION instance_set_deletion_log(p_id uuid)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF p_id IS NULL THEN RAISE EXCEPTION 'deletion log id required' USING ERRCODE = '22004'; END IF;
  UPDATE instance_state SET deletion_log_id = p_id WHERE deletion_log_id IS NULL;
END $$;

CREATE FUNCTION purge_workspace_audit(p_workspace uuid, p_limit integer)
RETURNS bigint
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE n bigint;
BEGIN
  PERFORM lock_deletable_workspace(p_workspace);
  DELETE FROM audit_events e
   WHERE e.workspace_id = p_workspace AND (e.occurred_at, e.id) IN (
     SELECT x.occurred_at, x.id FROM audit_events x WHERE x.workspace_id = p_workspace
      ORDER BY x.occurred_at, x.id LIMIT least(greatest(p_limit, 0), 10000));
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN
    UPDATE workspaces SET deletion_audit_rows = deletion_audit_rows + n WHERE id = p_workspace;
  END IF;
  RETURN n;
END $$;

CREATE FUNCTION delete_workspace(p_workspace uuid)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE requested timestamptz; org uuid; gone jsonb; n bigint;
BEGIN
  requested := lock_deletable_workspace(p_workspace);
  IF EXISTS (SELECT 1 FROM social_accounts a WHERE a.workspace_id = p_workspace AND a.status <> 'disconnected') THEN
    RAISE EXCEPTION 'a channel of this workspace is still connected' USING ERRCODE = 'KR001';
  END IF;
  SELECT w.organization_id INTO org FROM workspaces w WHERE w.id = p_workspace;
  -- Two last workspaces that go at once would each see the other, and the organization would stay.
  PERFORM 1 FROM organizations o WHERE o.id = org FOR UPDATE;

  DELETE FROM audit_events WHERE workspace_id = p_workspace;
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM audit_seals WHERE workspace_id = p_workspace;
  SELECT jsonb_build_object(
           'posts', (SELECT count(*) FROM posts x WHERE x.workspace_id = p_workspace),
           'media', (SELECT count(*) FROM media_assets x WHERE x.workspace_id = p_workspace),
           'channels', (SELECT count(*) FROM social_accounts x WHERE x.workspace_id = p_workspace),
           'members', (SELECT count(*) FROM memberships x WHERE x.workspace_id = p_workspace),
           'audit_rows', w.deletion_audit_rows + n)
    INTO gone FROM workspaces w WHERE w.id = p_workspace;

  DELETE FROM workspaces WHERE id = p_workspace;
  INSERT INTO deletion_receipts (subject_kind, subject_id, requested_at, counts)
  VALUES ('workspace', p_workspace, requested, gone);
  IF NOT EXISTS (SELECT 1 FROM workspaces w WHERE w.organization_id = org) THEN
    DELETE FROM organizations WHERE id = org;
    INSERT INTO deletion_receipts (subject_kind, subject_id, requested_at, counts)
    VALUES ('organization', org, requested, jsonb_build_object('workspaces', 1));
  END IF;
END $$;

-- The backup cannot know about a later undo, so a restore gives every closed workspace its 7 days again.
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
  UPDATE workspaces SET deletion_requested_at = now() WHERE deletion_requested_at IS NOT NULL;
  DELETE FROM sessions;
  links := restore_end_review_links();
  paused := restore_pause_access();
  hooks := restore_pause_webhooks();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored',
          jsonb_build_object('epoch', e, 'review_links_ended', links, 'webhooks_paused', hooks) || paused);
  RETURN e;
END $$;

CREATE OR REPLACE FUNCTION sweep_due_webhook_deliveries(p_limit integer)
RETURNS TABLE (workspace_id uuid, delivery_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT d.workspace_id, d.id FROM webhook_deliveries d JOIN workspaces w ON w.id = d.workspace_id
   WHERE d.state IN ('pending','retry_wait','delivering') AND d.next_attempt_at <= now() AND NOT instance_paused()
     AND w.deletion_requested_at IS NULL
     AND NOT EXISTS (SELECT 1 FROM webhook_endpoints e WHERE e.workspace_id = d.workspace_id AND e.id = d.endpoint_id
                        AND e.paused_at IS NOT NULL)
   ORDER BY d.next_attempt_at, d.workspace_id, d.id LIMIT least(greatest(p_limit, 0), 1000)
$$;

REVOKE ALL ON FUNCTION auth_user_closed_workspaces(uuid), sweep_deletable_workspaces(integer),
  list_pending_deletions(), instance_set_deletion_log(uuid), purge_workspace_audit(uuid, integer),
  delete_workspace(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_user_closed_workspaces(uuid), sweep_deletable_workspaces(integer),
  instance_set_deletion_log(uuid), purge_workspace_audit(uuid, integer), delete_workspace(uuid) TO kronaut_app;
GRANT EXECUTE ON FUNCTION list_pending_deletions() TO kronaut_operator;

-- The broker ends the channels of a workspace that is due, and checks that itself.
GRANT SELECT (id, deletion_requested_at) ON workspaces TO kronaut_broker;
