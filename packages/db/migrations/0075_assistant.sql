SET LOCAL lock_timeout = '5s';

CREATE TABLE assistant_settings (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces ON DELETE CASCADE,
  company text NOT NULL CHECK (company ~ '^[a-z][a-z0-9_]{0,63}$'),
  data_version integer NOT NULL CHECK (data_version > 0),
  enabled_by_user_id uuid NOT NULL REFERENCES users,
  enabled_at timestamptz NOT NULL
);

ALTER TABLE assistant_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON assistant_settings USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON assistant_settings TO kronaut_app;

CREATE TABLE assistant_runs (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  user_id uuid NOT NULL REFERENCES users,
  idempotency_key text NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 128),
  request_hash hash32 NOT NULL,
  state text NOT NULL DEFAULT 'running',
  answer jsonb,
  month date NOT NULL CHECK (extract(day FROM month) = 1),
  reserved_micro_usd bigint NOT NULL CHECK (reserved_micro_usd >= 0),
  cost_micro_usd bigint CHECK (cost_micro_usd >= 0),
  model text NOT NULL CHECK (length(model) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  PRIMARY KEY (workspace_id, id),
  UNIQUE (workspace_id, user_id, idempotency_key),
  CONSTRAINT ck_assistant_runs_state CHECK (state IN ('running','done','failed')),
  CONSTRAINT ck_assistant_runs_ended CHECK ((state = 'running') = (ended_at IS NULL)),
  CONSTRAINT ck_assistant_runs_running CHECK (state <> 'running' OR (answer IS NULL AND cost_micro_usd IS NULL))
);
CREATE INDEX ix_assistant_runs_created ON assistant_runs (workspace_id, created_at);

ALTER TABLE assistant_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON assistant_runs USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON assistant_runs TO kronaut_app;

ALTER TABLE access_grants ADD CONSTRAINT ck_access_grants_assistant_scopes
  CHECK (kind <> 'internal_ai' OR scopes = ARRAY['posts:draft']::text[]) NOT VALID;
ALTER TABLE access_grants VALIDATE CONSTRAINT ck_access_grants_assistant_scopes;

-- Asks for a grant that may hold a token rather than for the assistant's: a grant that this
-- statement or another transaction is still inserting isn't visible here, and would slip through.
CREATE FUNCTION trg_grant_token_kind_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM public.access_grants g
    WHERE g.workspace_id = NEW.workspace_id AND g.id = NEW.grant_id AND g.kind <> 'internal_ai'
    FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'a token needs an existing grant other than the assistant''s' USING ERRCODE = 'KR006';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_grant_token_kind_guard BEFORE INSERT OR UPDATE OF workspace_id, grant_id ON grant_tokens
  FOR EACH ROW EXECUTE FUNCTION trg_grant_token_kind_guard();

-- Otherwise a key that already holds a token could become the assistant's grant, or hand it its id.
CREATE FUNCTION trg_access_grant_identity_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.workspace_id, NEW.id, NEW.kind) IS DISTINCT FROM (OLD.workspace_id, OLD.id, OLD.kind) THEN
    RAISE EXCEPTION 'the workspace, id and kind of a grant never change' USING ERRCODE = 'KR005';
  END IF;
  IF OLD.kind = 'internal_ai' AND OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS NULL THEN
    RAISE EXCEPTION 'a revoked grant of the assistant stays revoked' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_access_grant_identity_guard BEFORE UPDATE OF workspace_id, id, kind, revoked_at ON access_grants
  FOR EACH ROW EXECUTE FUNCTION trg_access_grant_identity_guard();
