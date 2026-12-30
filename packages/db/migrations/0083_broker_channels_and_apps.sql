SET LOCAL lock_timeout = '5s';

-- What a connect needs between its steps (PRD-010, slice 3). Only the broker reads it: the app has no grant at all.
CREATE TABLE channel_connects (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL,
  step text NOT NULL CHECK (step IN ('callback','choice')),
  token_hash bytea NOT NULL CHECK (octet_length(token_hash) = 32),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  session_hash bytea CHECK (octet_length(session_hash) = 32),
  provider text NOT NULL CHECK (provider ~ '^[a-z0-9_]{2,32}$'),
  provider_app_id uuid NOT NULL REFERENCES provider_apps ON DELETE CASCADE,
  client_key_id uuid REFERENCES provider_app_keys ON DELETE CASCADE,
  ciphertext bytea NOT NULL, nonce bytea NOT NULL, wrapped_dek bytea NOT NULL, kek_version smallint NOT NULL,
  aad_v smallint NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  UNIQUE (workspace_id, step, token_hash),
  CHECK ((step = 'callback') = (session_hash IS NOT NULL))
);
CREATE INDEX ix_channel_connects_user ON channel_connects (user_id);
CREATE INDEX ix_channel_connects_app ON channel_connects (provider_app_id);
CREATE INDEX ix_channel_connects_key ON channel_connects (client_key_id) WHERE client_key_id IS NOT NULL;
ALTER TABLE channel_connects ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON channel_connects
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());

ALTER TABLE provider_apps
  ADD COLUMN has_client_secret boolean NOT NULL GENERATED ALWAYS AS (client_secret_ciphertext IS NOT NULL) STORED,
  ADD COLUMN has_bot_token boolean NOT NULL GENERATED ALWAYS AS (bot_token_ciphertext IS NOT NULL) STORED;

-- PostgreSQL fills the generated columns only after a BEFORE trigger, so NEW never has them.
CREATE OR REPLACE FUNCTION trg_provider_app_instance_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  free constant text[] := '{status,last_verified_at,updated_at,has_client_secret,has_bot_token}';
BEGIN
  IF OLD.workspace_id IS NULL
     AND (pg_has_role('kronaut_app', 'USAGE') OR pg_has_role('kronaut_broker', 'USAGE'))
     AND NOT pg_has_role('kronaut_operator', 'USAGE')
     AND (to_jsonb(NEW) - free) IS DISTINCT FROM (to_jsonb(OLD) - free) THEN
    RAISE EXCEPTION 'only the operator changes an instance app beyond its health' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

ALTER POLICY app_read ON provider_apps TO kronaut_app, kronaut_broker;
ALTER POLICY app_register ON provider_apps TO kronaut_app, kronaut_broker;
ALTER POLICY app_health ON provider_apps TO kronaut_app, kronaut_broker;
ALTER POLICY workspace_app_register ON provider_apps TO kronaut_app, kronaut_broker;
ALTER POLICY workspace_app_update ON provider_apps TO kronaut_app, kronaut_broker;

-- The subquery is itself held by the policies of provider_apps, so a key is seen only with its app.
ALTER TABLE provider_app_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY operator_all ON provider_app_keys TO kronaut_operator USING (true) WITH CHECK (true);
CREATE POLICY with_its_app ON provider_app_keys FOR SELECT TO kronaut_app, kronaut_broker
  USING (EXISTS (SELECT FROM provider_apps a WHERE a.id = provider_app_id));

GRANT SELECT, INSERT, DELETE ON channel_connects TO kronaut_broker;
GRANT SELECT, INSERT, UPDATE (status, last_verified_at, client_secret_ciphertext, client_secret_nonce,
  client_secret_wrapped_dek, kek_version, bot_token_ciphertext, bot_token_nonce, bot_token_wrapped_dek,
  bot_token_kek_version, bot_username) ON provider_apps TO kronaut_broker;
GRANT SELECT ON provider_app_keys TO kronaut_broker;
GRANT SELECT, INSERT, UPDATE (provider_app_id, account_kind, handle, display_name, profile_url, provider_subject_id,
  status, status_reason, status_changed_at, access_expires_at, refresh_expires_at, last_error_at, last_error_code,
  capabilities) ON social_accounts TO kronaut_broker;
GRANT SELECT, INSERT, DELETE, UPDATE (ciphertext, nonce, wrapped_dek, kek_version, aad_v, version, granted_scopes,
  access_expires_at, refresh_expires_at, client_key_id, updated_at) ON account_credentials TO kronaut_broker;
GRANT SELECT, INSERT, UPDATE (occurrences, last_seen_at, resolved_at) ON channel_incidents TO kronaut_broker;
GRANT INSERT ON webhook_events, webhook_deliveries, notifications TO kronaut_broker;
GRANT SELECT (workspace_id, user_id, dedupe_key) ON notifications TO kronaut_broker;
GRANT SELECT (workspace_id, user_id, role, resource_scope, can_approve) ON memberships TO kronaut_broker;
GRANT SELECT ON audit_events TO kronaut_broker;
-- Wiping a channel's data ends the exports that still hold it.
GRANT SELECT (workspace_id, state, expires_at), UPDATE (outdated, expires_at) ON workspace_exports TO kronaut_broker;
