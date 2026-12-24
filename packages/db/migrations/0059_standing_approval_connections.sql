SET LOCAL lock_timeout = '5s';

-- What the consent page showed about the app, kept so the person who grants a standing approval sees it too
-- (ADR-0101). A connection made before this has no redirect host and must connect again first.
ALTER TABLE access_grants ADD COLUMN oauth_redirect_origin text, ADD COLUMN oauth_client_host text;
ALTER TABLE access_grants ADD CONSTRAINT ck_access_grants_oauth_hosts CHECK (
  (kind = 'oauth' OR (oauth_redirect_origin IS NULL AND oauth_client_host IS NULL))
  AND length(oauth_redirect_origin) BETWEEN 1 AND 2048 AND length(oauth_client_host) BETWEEN 1 AND 2048) NOT VALID;
ALTER TABLE access_grants VALIDATE CONSTRAINT ck_access_grants_oauth_hosts;

-- With no live refresh token left the agent can't come back, so its connection has ended, swept or not (ADR-0088).
CREATE FUNCTION oauth_family_live(ws uuid, agent uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.grant_tokens r
     WHERE r.workspace_id = ws AND r.grant_id = agent AND r.kind = 'refresh'
       AND r.used_at IS NULL AND r.revoked_at IS NULL AND r.expires_at > now())
$$;

-- The built-in assistant ('internal_ai') never holds a standing approval (ADR-0099, ADR-0101).
CREATE FUNCTION standing_agent_live(ws uuid, agent uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.access_grants g
     WHERE g.workspace_id = ws AND g.id = agent AND g.revoked_at IS NULL
       AND (g.expires_at IS NULL OR g.expires_at > now())
       AND (g.kind = 'api_key' OR (g.kind = 'oauth' AND public.oauth_family_live(ws, g.id))))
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
