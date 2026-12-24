SET LOCAL lock_timeout = '5s';

-- The restore pause (ADR-0111): what a restore brings back does nothing until an owner or admin confirms it.
ALTER TABLE access_grants ADD COLUMN paused_at timestamptz;
ALTER TABLE standing_approvals ADD COLUMN paused_at timestamptz;

CREATE FUNCTION access_grant_ended(ws uuid, agent uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.access_grants g
     WHERE g.workspace_id = ws AND g.id = agent AND g.revoked_at IS NULL
       AND (g.expires_at IS NULL OR g.expires_at > now())
       AND (g.kind <> 'oauth' OR public.oauth_family_live(ws, g.id)))
$$;

-- Whether a grant may act. Everything that acts for a grant without its token asks this, so a pause can't be missed.
CREATE FUNCTION access_grant_live(ws uuid, agent uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT NOT public.access_grant_ended(ws, agent) AND EXISTS (
    SELECT 1 FROM public.access_grants g WHERE g.workspace_id = ws AND g.id = agent AND g.paused_at IS NULL)
$$;

-- The built-in assistant ('internal_ai') never holds a standing approval (ADR-0099, ADR-0101).
CREATE OR REPLACE FUNCTION standing_agent_live(ws uuid, agent uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT public.access_grant_live(ws, agent) AND EXISTS (
    SELECT 1 FROM public.access_grants g
     WHERE g.workspace_id = ws AND g.id = agent AND g.kind IN ('api_key','oauth'))
$$;

CREATE OR REPLACE FUNCTION standing_cover_problem(ws uuid, standing uuid, api_key uuid, dest uuid, at timestamptz)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE s record; d record; sponsor uuid; live_self boolean; policy_min smallint; tz text; used integer;
BEGIN
  SELECT * INTO s FROM public.standing_approvals WHERE workspace_id = ws AND id = standing FOR UPDATE;
  SELECT post_id, social_account_id INTO d FROM public.post_destinations WHERE workspace_id = ws AND id = dest;
  IF s.id IS NULL OR d.post_id IS NULL OR s.grant_id IS DISTINCT FROM api_key
     OR s.social_account_id IS DISTINCT FROM d.social_account_id THEN
    RETURN 'mismatch';
  END IF;
  IF s.revoked_at IS NOT NULL THEN RETURN 'revoked'; END IF;
  IF s.paused_at IS NOT NULL THEN RETURN 'paused'; END IF;
  -- It covers posts this agent writes: a person may edit one, another agent may not.
  IF NOT EXISTS (SELECT 1 FROM public.posts p WHERE p.workspace_id = ws AND p.id = d.post_id
                    AND p.created_by_grant_id = api_key AND NOT p.other_key_edited) THEN
    RETURN 'author';
  END IF;
  SELECT g.sponsor_user_id INTO sponsor FROM public.access_grants g
   WHERE g.workspace_id = ws AND g.id = api_key AND public.standing_agent_live(ws, g.id);
  IF sponsor IS NULL THEN RETURN 'key_inactive'; END IF;
  IF NOT public.standing_granter_qualifies(ws, s.granted_by_user_id, s.social_account_id) THEN
    RETURN 'granter';
  END IF;
  WITH live_brands AS (
    SELECT DISTINCT a.brand_id FROM public.post_destinations pd
      JOIN public.social_accounts a ON a.workspace_id = pd.workspace_id AND a.id = pd.social_account_id
     WHERE pd.workspace_id = ws AND pd.post_id = d.post_id AND pd.state <> 'canceled'
  ), sources AS (
    SELECT brand_id FROM live_brands
    UNION ALL SELECT NULL::uuid WHERE NOT EXISTS (SELECT 1 FROM live_brands)
  )
  SELECT bool_and(coalesce(p.allow_self_approval, false)),
         max(p.required_approvals) FILTER (WHERE p.mode = 'required')
    INTO live_self, policy_min
    FROM sources src
    LEFT JOIN LATERAL (
      SELECT q.mode, q.required_approvals, q.allow_self_approval FROM public.approval_policies q
       WHERE q.workspace_id = ws AND (q.brand_id = src.brand_id OR q.brand_id IS NULL)
       ORDER BY q.brand_id NULLS LAST LIMIT 1) p ON true;
  IF coalesce(policy_min, 1) > 1 OR (s.granted_by_user_id = sponsor AND NOT coalesce(live_self, false)) THEN
    RETURN 'policy';
  END IF;
  IF at IS NULL OR at < s.window_start OR at >= s.window_end THEN RETURN 'window'; END IF;
  SELECT timezone INTO tz FROM public.workspaces WHERE id = ws;
  SELECT count(*) INTO used FROM public.post_destinations pd
   WHERE pd.workspace_id = ws AND pd.standing_approval_id = standing AND pd.id <> dest
     AND pd.state <> 'draft'
     AND (pd.scheduled_at AT TIME ZONE tz)::date = (at AT TIME ZONE tz)::date;
  IF used >= s.daily_cap THEN RETURN 'cap'; END IF;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION trg_standing_approval_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Setting or lifting the restore pause alone is trg_restore_pause_guard's to judge.
  IF TG_OP = 'UPDATE' AND NEW.paused_at IS DISTINCT FROM OLD.paused_at
     AND to_jsonb(NEW) - 'paused_at' = to_jsonb(OLD) - 'paused_at' THEN
    RETURN NEW;
  END IF;
  IF app_actor() NOT LIKE 'user:%' THEN
    RAISE EXCEPTION 'only a person grants or revokes a standing approval' USING ERRCODE = 'KR006';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.granted_by_user_id IS DISTINCT FROM app_actor_id('user') THEN
      RAISE EXCEPTION 'granted_by must be the acting user' USING ERRCODE = 'KR006';
    END IF;
    IF NEW.revoked_at IS NOT NULL OR NEW.revoked_by_user_id IS NOT NULL THEN
      RAISE EXCEPTION 'standing approvals start unrevoked' USING ERRCODE = 'KR001';
    END IF;
    IF NOT public.standing_agent_live(NEW.workspace_id, NEW.grant_id) THEN
      RAISE EXCEPTION 'a standing approval needs a live API key or connection' USING ERRCODE = 'KR006';
    END IF;
    IF EXISTS (SELECT 1 FROM public.access_grants g WHERE g.workspace_id = NEW.workspace_id
                  AND g.id = NEW.grant_id AND g.kind = 'oauth' AND g.oauth_redirect_origin IS NULL) THEN
      RAISE EXCEPTION 'the connection has no recorded redirect host' USING ERRCODE = 'KR006';
    END IF;
    IF NOT public.standing_granter_qualifies(NEW.workspace_id, NEW.granted_by_user_id, NEW.social_account_id) THEN
      RAISE EXCEPTION 'the granter may not approve on this channel' USING ERRCODE = 'KR006';
    END IF;
    NEW.created_at := now();
    RETURN NEW;
  END IF;
  IF OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL
     OR (NEW.workspace_id, NEW.id, NEW.grant_id, NEW.social_account_id, NEW.granted_by_user_id, NEW.window_start,
         NEW.window_end, NEW.daily_cap, NEW.created_at)
     IS DISTINCT FROM (OLD.workspace_id, OLD.id, OLD.grant_id, OLD.social_account_id, OLD.granted_by_user_id,
         OLD.window_start, OLD.window_end, OLD.daily_cap, OLD.created_at) THEN
    RAISE EXCEPTION 'a standing approval can only be revoked, once' USING ERRCODE = 'KR005';
  END IF;
  IF NEW.revoked_by_user_id IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'revoked_by must be the acting user' USING ERRCODE = 'KR006';
  END IF;
  NEW.revoked_at := now();
  RETURN NEW;
END $$;

-- Only a restore pauses, and only an owner or admin confirms: the agent first, then each standing approval, which
-- also needs someone who could grant it.
CREATE FUNCTION trg_restore_pause_guard() RETURNS trigger LANGUAGE plpgsql AS $$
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
  IF NEW.paused_at IS NOT NULL OR OLD.revoked_at IS NOT NULL THEN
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
CREATE TRIGGER trg_restore_pause_guard BEFORE INSERT OR UPDATE ON access_grants
  FOR EACH ROW EXECUTE FUNCTION trg_restore_pause_guard();
CREATE TRIGGER trg_restore_pause_guard BEFORE INSERT OR UPDATE ON standing_approvals
  FOR EACH ROW EXECUTE FUNCTION trg_restore_pause_guard();

-- The token lookup tells a pause apart, so the app can say why it refuses. A paused row carries no scopes, so an app
-- version that doesn't know the pause can do nothing with it either.
DROP FUNCTION auth_lookup_grant_token(bytea);
CREATE FUNCTION auth_lookup_grant_token(p_hash bytea)
RETURNS TABLE (workspace_id uuid, grant_id uuid, token_kind text, scopes text[], sponsor_user_id uuid, paused boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT t.workspace_id, t.grant_id, t.kind, CASE WHEN g.paused_at IS NULL THEN g.scopes ELSE '{}'::text[] END,
         g.sponsor_user_id, g.paused_at IS NOT NULL
    FROM grant_tokens t JOIN access_grants g ON g.workspace_id = t.workspace_id AND g.id = t.grant_id
   WHERE t.token_hash = p_hash AND t.revoked_at IS NULL AND g.revoked_at IS NULL
     AND (t.expires_at IS NULL OR t.expires_at > now()) AND (g.expires_at IS NULL OR g.expires_at > now())
$$;
REVOKE ALL ON FUNCTION auth_lookup_grant_token(bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_lookup_grant_token(bytea) TO kronaut_app;

-- Only instance_mark_restored() calls this; the command line tool looks for it to tell whether a restored schema can.
-- The locks wait for one that is still being made. A sign-in code would open a connection that never paused. A standing
-- approval pauses even after its window, because it still covers a post that goes out late.
CREATE FUNCTION restore_pause_access()
RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE agents integer; standing integer;
BEGIN
  PERFORM set_config('app.actor', 'cli', true);
  LOCK TABLE oauth_codes, access_grants, standing_approvals IN EXCLUSIVE MODE;
  DELETE FROM oauth_codes WHERE redeemed_at IS NULL;
  UPDATE access_grants SET paused_at = now()
   WHERE kind IN ('api_key','oauth') AND paused_at IS NULL AND revoked_at IS NULL
     AND (expires_at IS NULL OR expires_at > now());
  GET DIAGNOSTICS agents = ROW_COUNT;
  UPDATE standing_approvals SET paused_at = now()
   WHERE paused_at IS NULL AND revoked_at IS NULL;
  GET DIAGNOSTICS standing = ROW_COUNT;
  RETURN jsonb_build_object('agents_paused', agents, 'standing_approvals_paused', standing);
END $$;
REVOKE ALL ON FUNCTION restore_pause_access() FROM PUBLIC;

-- The lock comes first: it waits for a sign-in that is still being written, so that session ends too.
CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer; paused jsonb;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine'
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  DELETE FROM sessions;
  links := restore_end_review_links();
  paused := restore_pause_access();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored', jsonb_build_object('epoch', e, 'review_links_ended', links) || paused);
  RETURN e;
END $$;

-- A backup from before this migration was restored without the pause, so it starts here.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM instance_state WHERE paused_reason = 'restore_quarantine') THEN
    INSERT INTO security_events (kind, detail) VALUES ('instance.access_paused', restore_pause_access());
  END IF;
END $$;
