SET LOCAL lock_timeout = '5s';

-- A person's consent to one destination's content and the choices its provider asks for (ADR-0087).
CREATE TABLE destination_consents (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  destination_id uuid NOT NULL,
  content_hash hash32 NOT NULL,
  content_hash_v smallint NOT NULL,
  settings jsonb NOT NULL,
  via text NOT NULL CHECK (via IN ('approve','schedule')),
  request_id uuid,
  user_id uuid NOT NULL REFERENCES users,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, destination_id) REFERENCES post_destinations ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, request_id, destination_id) REFERENCES approval_request_destinations,
  CONSTRAINT ck_consent_via CHECK ((via = 'approve') = (request_id IS NOT NULL))
);
CREATE INDEX ix_consent_destination ON destination_consents
  (workspace_id, destination_id, content_hash, created_at DESC);
CREATE INDEX ix_consent_request ON destination_consents (workspace_id, request_id, destination_id);
CREATE UNIQUE INDEX ux_consent_approver ON destination_consents (workspace_id, request_id, destination_id, user_id)
  WHERE via = 'approve';

ALTER TABLE destination_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON destination_consents USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT ON destination_consents TO kronaut_app;

-- The backstop that no key, reviewer or job writes consent: only the acting person, and only to what they decide or freeze.
CREATE FUNCTION trg_destination_consent_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF app_actor() NOT LIKE 'user:%' OR NEW.user_id IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'only the acting person gives consent' USING ERRCODE = 'KR006';
  END IF;
  IF NEW.via = 'approve' THEN
    IF NOT EXISTS (SELECT 1 FROM public.approval_requests r
                    WHERE r.workspace_id = NEW.workspace_id AND r.id = NEW.request_id AND r.state = 'open'
                      AND r.content_hash_v = NEW.content_hash_v)
       OR NOT EXISTS (SELECT 1 FROM public.approval_decisions d
                       WHERE d.workspace_id = NEW.workspace_id AND d.request_id = NEW.request_id
                         AND d.user_id = NEW.user_id AND d.decision = 'approve')
       OR NOT EXISTS (SELECT 1 FROM public.approval_request_destinations a
                       WHERE a.workspace_id = NEW.workspace_id AND a.request_id = NEW.request_id
                         AND a.destination_id = NEW.destination_id AND a.content_hash = NEW.content_hash) THEN
      RAISE EXCEPTION 'consent by approval needs the approver''s approve decision on the open request'
        USING ERRCODE = 'KR004';
    END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM public.post_destinations pd
                     WHERE pd.workspace_id = NEW.workspace_id AND pd.id = NEW.destination_id
                       AND pd.content_hash = NEW.content_hash AND pd.content_hash_v = NEW.content_hash_v) THEN
    RAISE EXCEPTION 'consent by schedule must match the frozen content' USING ERRCODE = 'KR004';
  END IF;
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_destination_consent_guard BEFORE INSERT ON destination_consents
  FOR EACH ROW EXECUTE FUNCTION trg_destination_consent_guard();
CREATE TRIGGER trg_destination_consent_immutable BEFORE UPDATE ON destination_consents
  FOR EACH ROW EXECUTE FUNCTION forbid_update();
