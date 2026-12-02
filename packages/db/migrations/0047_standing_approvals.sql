SET LOCAL lock_timeout = '5s';

CREATE TABLE standing_approvals (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  grant_id uuid NOT NULL,
  social_account_id uuid NOT NULL,
  granted_by_user_id uuid NOT NULL REFERENCES users,
  window_start timestamptz NOT NULL,
  window_end timestamptz NOT NULL,
  daily_cap smallint NOT NULL CHECK (daily_cap BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by_user_id uuid REFERENCES users,
  PRIMARY KEY (workspace_id, id),
  UNIQUE (workspace_id, id, grant_id, social_account_id),
  FOREIGN KEY (workspace_id, grant_id) REFERENCES access_grants ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, social_account_id) REFERENCES social_accounts ON DELETE CASCADE,
  CONSTRAINT ck_standing_window CHECK (window_start >= created_at AND window_end > window_start
    AND window_end <= created_at + interval '90 days'),
  CONSTRAINT ck_standing_revoked CHECK ((revoked_at IS NULL) = (revoked_by_user_id IS NULL))
);
CREATE UNIQUE INDEX ux_standing_live ON standing_approvals (workspace_id, grant_id, social_account_id)
  WHERE revoked_at IS NULL;
CREATE INDEX ix_standing_account ON standing_approvals (workspace_id, social_account_id);

ALTER TABLE standing_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON standing_approvals USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, UPDATE ON standing_approvals TO kronaut_app;

-- A standing approval covers posts its key writes (ADR-0084), so the post remembers another key's write.
ALTER TABLE posts ADD COLUMN other_key_edited boolean NOT NULL DEFAULT false;

CREATE FUNCTION trg_other_key_edited_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'other_key_edited is never cleared' USING ERRCODE = 'KR005';
END $$;
CREATE TRIGGER trg_other_key_edited_guard BEFORE UPDATE OF other_key_edited ON posts
  FOR EACH ROW WHEN (OLD.other_key_edited AND NOT NEW.other_key_edited)
  EXECUTE FUNCTION trg_other_key_edited_guard();

CREATE FUNCTION mark_agent_write(ws uuid, post uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE public.posts SET agent_dirty = true,
         other_key_edited = other_key_edited OR created_by_grant_id IS DISTINCT FROM public.app_actor_id('grant')
   WHERE workspace_id = ws AND id = post
$$;

CREATE OR REPLACE FUNCTION trg_mark_agent_dirty() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r record := coalesce(NEW, OLD); p uuid;
BEGIN
  IF coalesce(current_setting('app.actor', true), '') NOT LIKE 'grant:%' THEN RETURN NULL; END IF;
  IF TG_TABLE_NAME = 'item_media' THEN
    SELECT post_id INTO p FROM public.variant_items WHERE workspace_id = r.workspace_id AND id = r.item_id;
  ELSE
    p := r.post_id;
  END IF;
  PERFORM public.mark_agent_write(r.workspace_id, p);
  RETURN NULL;
END $$;

CREATE FUNCTION standing_granter_qualifies(ws uuid, granter uuid, account uuid) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships m
      JOIN public.social_accounts a ON a.workspace_id = m.workspace_id AND a.id = account
     WHERE m.workspace_id = ws AND m.user_id = granter AND m.can_approve
       AND (m.resource_scope = 'workspace' OR EXISTS (
         SELECT 1 FROM public.access_scopes x
          WHERE x.workspace_id = ws AND x.user_id = granter
            AND (x.social_account_id = a.id OR x.brand_id = a.brand_id OR x.location_id = a.location_id))))
$$;

-- One rule for the server and the destination guard (ADR-0084): NULL means the cover holds, else why it doesn't.
-- The row lock serialises the cap count of concurrent schedulings under one standing approval.
CREATE FUNCTION standing_cover_problem(ws uuid, standing uuid, api_key uuid, dest uuid, at timestamptz)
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
  -- It covers posts this key writes: a person may edit one, another key may not.
  IF NOT EXISTS (SELECT 1 FROM public.posts p WHERE p.workspace_id = ws AND p.id = d.post_id
                    AND p.created_by_grant_id = api_key AND NOT p.other_key_edited) THEN
    RETURN 'author';
  END IF;
  SELECT g.sponsor_user_id INTO sponsor FROM public.access_grants g
   WHERE g.workspace_id = ws AND g.id = api_key AND g.kind = 'api_key' AND g.revoked_at IS NULL
     AND (g.expires_at IS NULL OR g.expires_at > now());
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

CREATE FUNCTION trg_standing_approval_guard() RETURNS trigger LANGUAGE plpgsql AS $$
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
    IF NOT EXISTS (SELECT 1 FROM public.access_grants g
        WHERE g.workspace_id = NEW.workspace_id AND g.id = NEW.grant_id AND g.kind = 'api_key'
          AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at > now())) THEN
      RAISE EXCEPTION 'a standing approval needs a live API key' USING ERRCODE = 'KR006';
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
CREATE TRIGGER trg_standing_approval_guard BEFORE INSERT OR UPDATE ON standing_approvals
  FOR EACH ROW EXECUTE FUNCTION trg_standing_approval_guard();

ALTER TABLE post_destinations ADD COLUMN standing_approval_id uuid;

-- The binding names the key that scheduled it, so a person's reschedule or re-freeze cannot keep the cover.
ALTER TABLE post_destinations ADD CONSTRAINT fk_dest_standing
  FOREIGN KEY (workspace_id, standing_approval_id, scheduled_by_grant_id, social_account_id)
  REFERENCES standing_approvals (workspace_id, id, grant_id, social_account_id) NOT VALID;
ALTER TABLE post_destinations VALIDATE CONSTRAINT fk_dest_standing;

ALTER TABLE post_destinations ADD CONSTRAINT ck_dest_standing_shape CHECK (standing_approval_id IS NULL
  OR (approval_request_id IS NULL AND (state = 'canceled' OR (scheduled_by_grant_id IS NOT NULL AND state <> 'draft'))))
  NOT VALID;
ALTER TABLE post_destinations VALIDATE CONSTRAINT ck_dest_standing_shape;

ALTER TABLE post_destinations ADD CONSTRAINT ck_dest_approval_covered CHECK (NOT approval_required
  OR state IN ('draft','canceled') OR approval_request_id IS NOT NULL OR standing_approval_id IS NOT NULL) NOT VALID;
ALTER TABLE post_destinations VALIDATE CONSTRAINT ck_dest_approval_covered;
ALTER TABLE post_destinations DROP CONSTRAINT ck_dest_approval_required;

CREATE OR REPLACE FUNCTION trg_dest_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE req_state text; problem text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.state <> 'draft' OR NEW.approval_request_id IS NOT NULL OR NEW.standing_approval_id IS NOT NULL
       OR NEW.version <> 1 THEN
      RAISE EXCEPTION 'destinations are inserted as unbound drafts at version 1' USING ERRCODE = 'KR001';
    END IF;
    IF app_actor() LIKE 'grant:%' THEN
      PERFORM public.mark_agent_write(NEW.workspace_id, NEW.post_id);
    END IF;
    RETURN NEW;
  END IF;

  IF (NEW.workspace_id, NEW.id, NEW.post_id, NEW.social_account_id, NEW.provider)
     IS DISTINCT FROM (OLD.workspace_id, OLD.id, OLD.post_id, OLD.social_account_id, OLD.provider) THEN
    RAISE EXCEPTION 'destination identity is immutable; swap = new row' USING ERRCODE = 'KR005';
  END IF;

  IF NEW.state IS DISTINCT FROM OLD.state THEN
    IF NOT EXISTS (SELECT 1 FROM public.destination_transitions WHERE from_state = OLD.state AND to_state = NEW.state) THEN
      RAISE EXCEPTION 'illegal destination transition % -> %', OLD.state, NEW.state USING ERRCODE = 'KR001';
    END IF;
    IF NEW.version <> OLD.version + 1 THEN
      RAISE EXCEPTION 'state change requires version + 1' USING ERRCODE = 'KR002';
    END IF;
    IF NEW.state = 'scheduled' AND app_actor() LIKE 'grant:%' AND NEW.approval_request_id IS NULL
       AND NEW.standing_approval_id IS NULL THEN
      RAISE EXCEPTION 'a grant may only schedule an approved destination' USING ERRCODE = 'KR006';
    END IF;
  ELSIF NEW.version NOT IN (OLD.version, OLD.version + 1) THEN
    RAISE EXCEPTION 'version may only advance by 1' USING ERRCODE = 'KR002';
  END IF;

  IF OLD.state = 'published' AND (NEW.frozen_post_version, NEW.content_hash, NEW.settings, NEW.scheduled_at,
       NEW.approval_request_id, NEW.standing_approval_id, NEW.remote_id) IS DISTINCT FROM (OLD.frozen_post_version,
       OLD.content_hash, OLD.settings, OLD.scheduled_at, OLD.approval_request_id, OLD.standing_approval_id,
       OLD.remote_id) THEN
    RAISE EXCEPTION 'published destinations are immutable' USING ERRCODE = 'KR005';
  END IF;

  -- variant_id -> NULL is allowed: that is the ON DELETE SET NULL action, and the worker reads the snapshot anyway.
  IF OLD.frozen_post_version IS NOT NULL
     AND NEW.frozen_post_version IS NOT DISTINCT FROM OLD.frozen_post_version
     AND (NEW.settings, NEW.publish_type, NEW.delivery_mode, NEW.skip_signature) IS DISTINCT FROM (OLD.settings, OLD.publish_type, OLD.delivery_mode, OLD.skip_signature)
  THEN
    RAISE EXCEPTION 'frozen destination edited without re-freeze' USING ERRCODE = 'KR003';
  END IF;
  IF OLD.frozen_post_version IS NOT NULL AND NEW.frozen_post_version IS NOT DISTINCT FROM OLD.frozen_post_version
     AND NEW.variant_id IS NOT NULL AND NEW.variant_id IS DISTINCT FROM OLD.variant_id THEN
    RAISE EXCEPTION 'frozen destination edited without re-freeze' USING ERRCODE = 'KR003';
  END IF;

  IF NEW.approval_request_id IS NOT NULL AND NEW.approval_request_id IS DISTINCT FROM OLD.approval_request_id THEN
    SELECT state INTO req_state FROM public.approval_requests
     WHERE workspace_id = NEW.workspace_id AND id = NEW.approval_request_id;
    IF req_state IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION 'approval request % is %, not approved', NEW.approval_request_id, coalesce(req_state, 'missing')
        USING ERRCODE = 'KR004';
    END IF;
  END IF;

  -- Checked when the key schedules and again at the claim (ADR-0084); a person never schedules under one.
  IF NEW.standing_approval_id IS NOT NULL AND NEW.state IN ('scheduled','publishing')
     AND (NEW.state, NEW.scheduled_at, NEW.standing_approval_id)
         IS DISTINCT FROM (OLD.state, OLD.scheduled_at, OLD.standing_approval_id) THEN
    IF app_actor() LIKE 'user:%' THEN
      RAISE EXCEPTION 'a person cannot schedule under a standing approval' USING ERRCODE = 'KR006';
    END IF;
    -- A system move of a scheduled row (new tzdata) keeps the wall time; its claim checks the new instant.
    IF app_actor() LIKE 'grant:%' OR OLD.state IS DISTINCT FROM 'scheduled' OR NEW.state <> 'scheduled'
       OR NEW.standing_approval_id IS DISTINCT FROM OLD.standing_approval_id THEN
      problem := public.standing_cover_problem(NEW.workspace_id, NEW.standing_approval_id,
        coalesce(app_actor_id('grant'), OLD.scheduled_by_grant_id), NEW.id, NEW.scheduled_at);
      IF problem IS NOT NULL THEN
        RAISE EXCEPTION 'standing approval does not cover this destination: %', problem USING ERRCODE = 'KR004';
      END IF;
    END IF;
  END IF;

  IF app_actor() LIKE 'grant:%' AND (NEW.settings, NEW.variant_id, NEW.publish_type, NEW.skip_signature)
     IS DISTINCT FROM (OLD.settings, OLD.variant_id, OLD.publish_type, OLD.skip_signature) THEN
    PERFORM public.mark_agent_write(NEW.workspace_id, NEW.post_id);
  END IF;
  IF NEW.state = 'canceled' AND NEW.standing_approval_id IS DISTINCT FROM OLD.standing_approval_id
     AND NEW.standing_approval_id IS NOT NULL THEN
    RAISE EXCEPTION 'a canceled destination cannot take a standing approval' USING ERRCODE = 'KR006';
  END IF;
  IF OLD.state = 'canceled' AND OLD.standing_approval_id IS NOT NULL AND NEW.state = 'draft' THEN
    RAISE EXCEPTION 'a canceled destination that may have gone out stays canceled' USING ERRCODE = 'KR006';
  END IF;
  -- A canceled destination that may have gone out keeps its binding, so it still counts toward the cap (ADR-0085).
  -- It is judged once, on the cancel. A sending item on a cancelable destination is known unsent, so it doesn't count.
  IF NEW.state = 'draft' OR (NEW.state = 'canceled' AND OLD.state <> 'canceled' AND NOT EXISTS (
       SELECT 1 FROM public.destination_items i
        WHERE i.workspace_id = NEW.workspace_id AND i.destination_id = NEW.id
          AND i.state IN ('confirmed','unconfirmed'))) THEN
    NEW.standing_approval_id := NULL;
  END IF;
  RETURN NEW;
END $$;
