SET LOCAL lock_timeout = '5s';

CREATE TABLE workspace_exports (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  requested_by_user_id uuid NOT NULL REFERENCES users,
  state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','running','ready','failed','expired')),
  run_id uuid,
  outdated boolean NOT NULL DEFAULT false,
  error_code text CHECK (error_code IN ('internal','no_space','timed_out')),
  bytes bigint CHECK (bytes > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  expires_at timestamptz,
  PRIMARY KEY (workspace_id, id),
  CHECK (state <> 'running' OR (run_id IS NOT NULL AND started_at IS NOT NULL)),
  CHECK ((state = 'failed') = (error_code IS NOT NULL)),
  CHECK ((state IN ('ready','failed','expired')) = (finished_at IS NOT NULL)),
  CHECK ((state IN ('ready','expired')) = (bytes IS NOT NULL AND expires_at IS NOT NULL))
);

CREATE UNIQUE INDEX ux_workspace_exports_open ON workspace_exports (workspace_id)
  WHERE state IN ('queued','running');

ALTER TABLE workspace_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON workspace_exports USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON workspace_exports TO kronaut_app;
