SET LOCAL lock_timeout = '5s';

-- One chat app's client serves every workspace, so the table is instance-wide and default-deny: only the
-- SECURITY DEFINER functions below read or write it (ADR-0088, ADR-0056).
CREATE TABLE oauth_clients (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  client_id text NOT NULL UNIQUE CHECK (length(client_id) BETWEEN 1 AND 2048),
  registration text NOT NULL CHECK (registration IN ('metadata_document','dynamic')),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  redirect_uris text[] NOT NULL CHECK (cardinality(redirect_uris) BETWEEN 1 AND 10),
  fetched_at timestamptz,
  refetch_after timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_consented_at timestamptz,
  CONSTRAINT ck_oauth_clients_document_url CHECK ((registration = 'metadata_document') = (client_id ~ '^https://')),
  CONSTRAINT ck_oauth_clients_fetched CHECK
    ((registration = 'metadata_document') = (fetched_at IS NOT NULL AND refetch_after IS NOT NULL))
);
CREATE INDEX ix_oauth_clients_unconsented ON oauth_clients (created_at) WHERE last_consented_at IS NULL;

CREATE TABLE oauth_codes (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  code_hash hash32 NOT NULL UNIQUE,
  hash_key_version smallint NOT NULL,
  client_id uuid NOT NULL REFERENCES oauth_clients ON DELETE CASCADE,
  sponsor_user_id uuid NOT NULL REFERENCES users,
  redirect_uri text NOT NULL CHECK (length(redirect_uri) BETWEEN 1 AND 2048),
  code_challenge text NOT NULL CHECK (code_challenge ~ '^[A-Za-z0-9_-]{43}$'),
  resource text NOT NULL CHECK (length(resource) BETWEEN 1 AND 2048),
  scopes text[] NOT NULL CHECK (cardinality(scopes) > 0),
  resource_scope text NOT NULL CHECK (resource_scope IN ('workspace','restricted')),
  brand_ids uuid[] NOT NULL DEFAULT '{}',
  location_ids uuid[] NOT NULL DEFAULT '{}',
  account_ids uuid[] NOT NULL DEFAULT '{}',
  expires_at timestamptz NOT NULL,
  redeemed_at timestamptz,
  grant_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, grant_id) REFERENCES access_grants ON DELETE SET NULL (grant_id),
  CONSTRAINT ck_oauth_codes_grant_redeemed CHECK (grant_id IS NULL OR redeemed_at IS NOT NULL)
);
CREATE INDEX ix_oauth_codes_expires ON oauth_codes (expires_at);
CREATE INDEX ix_oauth_codes_client ON oauth_codes (client_id);

ALTER TABLE oauth_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON oauth_codes USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON oauth_codes TO kronaut_app;

ALTER TABLE access_grants ADD CONSTRAINT fk_access_grants_oauth_client FOREIGN KEY (oauth_client_id)
  REFERENCES oauth_clients ON DELETE RESTRICT NOT VALID;

ALTER TABLE access_grants VALIDATE CONSTRAINT fk_access_grants_oauth_client;

-- Registration answers NULL past 10,000 never-consented clients; the lock makes the count and the insert one step.
CREATE FUNCTION oauth_client_register(p_client_id text, p_name text, p_redirect_uris text[])
RETURNS uuid
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE created uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('oauth_client_register'));
  IF (SELECT count(*) FROM oauth_clients WHERE last_consented_at IS NULL) >= 10000 THEN
    RETURN NULL;
  END IF;
  INSERT INTO oauth_clients (client_id, registration, name, redirect_uris)
  VALUES (p_client_id, 'dynamic', p_name, p_redirect_uris)
  RETURNING id INTO created;
  RETURN created;
END $$;

CREATE FUNCTION oauth_client_put_document(p_client_id text, p_name text, p_redirect_uris text[],
                                          p_refetch_after timestamptz)
RETURNS uuid
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  INSERT INTO oauth_clients (client_id, registration, name, redirect_uris, fetched_at, refetch_after)
  VALUES (p_client_id, 'metadata_document', p_name, p_redirect_uris, now(),
          least(greatest(p_refetch_after, now()), now() + interval '24 hours'))
  ON CONFLICT (client_id) DO UPDATE
    SET name = EXCLUDED.name, redirect_uris = EXCLUDED.redirect_uris,
        fetched_at = EXCLUDED.fetched_at, refetch_after = EXCLUDED.refetch_after
    WHERE oauth_clients.registration = 'metadata_document'
  RETURNING id
$$;

CREATE FUNCTION oauth_client_find(p_client_id text)
RETURNS TABLE (id uuid, client_id text, registration text, name text, redirect_uris text[],
               refetch_after timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT id, client_id, registration, name, redirect_uris, refetch_after FROM oauth_clients
   WHERE client_id = p_client_id
$$;

CREATE FUNCTION oauth_client_consented(p_id uuid)
RETURNS void
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  UPDATE oauth_clients SET last_consented_at = now() WHERE id = p_id
$$;

-- The token endpoint knows only the code or token, so these name its workspace; the rest runs under that tenant.
CREATE FUNCTION auth_lookup_oauth_code(p_hash bytea)
RETURNS TABLE (workspace_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT workspace_id FROM oauth_codes WHERE code_hash = p_hash
$$;

CREATE FUNCTION auth_lookup_oauth_token(p_hash bytea)
RETURNS TABLE (workspace_id uuid, grant_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT t.workspace_id, t.grant_id
    FROM grant_tokens t JOIN access_grants g ON g.workspace_id = t.workspace_id AND g.id = t.grant_id
   WHERE t.token_hash = p_hash AND t.kind IN ('access','refresh') AND g.kind = 'oauth'
$$;

REVOKE ALL ON FUNCTION oauth_client_register(text, text, text[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION oauth_client_put_document(text, text, text[], timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION oauth_client_find(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION oauth_client_consented(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION auth_lookup_oauth_code(bytea) FROM PUBLIC;
REVOKE ALL ON FUNCTION auth_lookup_oauth_token(bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION oauth_client_register(text, text, text[]) TO kronaut_app;
GRANT EXECUTE ON FUNCTION oauth_client_put_document(text, text, text[], timestamptz) TO kronaut_app;
GRANT EXECUTE ON FUNCTION oauth_client_find(text) TO kronaut_app;
GRANT EXECUTE ON FUNCTION oauth_client_consented(uuid) TO kronaut_app;
GRANT EXECUTE ON FUNCTION auth_lookup_oauth_code(bytea) TO kronaut_app;
GRANT EXECUTE ON FUNCTION auth_lookup_oauth_token(bytea) TO kronaut_app;

CREATE OR REPLACE FUNCTION purge_instance_retention(p_limit integer)
RETURNS TABLE (relation text, affected bigint)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE lim integer := least(greatest(p_limit, 0), 10000); n bigint;
BEGIN
  DELETE FROM sessions WHERE id IN (SELECT id FROM sessions
    WHERE expires_at < now() OR idle_expires_at < now() ORDER BY id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'sessions'; affected := n; RETURN NEXT;

  DELETE FROM security_events WHERE id IN (SELECT id FROM security_events
    WHERE occurred_at < now() - interval '400 days' ORDER BY occurred_at, id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'security_events'; affected := n; RETURN NEXT;

  UPDATE security_events SET ip_prefix = NULL WHERE id IN (SELECT id FROM security_events
    WHERE ip_prefix IS NOT NULL AND occurred_at < now() - interval '90 days' ORDER BY occurred_at, id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'security_events.ip_prefix'; affected := n; RETURN NEXT;

  DELETE FROM inbound_events WHERE (source, external_id) IN (SELECT source, external_id FROM inbound_events
    WHERE received_at < now() - interval '30 days' ORDER BY received_at, source, external_id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'inbound_events'; affected := n; RETURN NEXT;

  DELETE FROM ephemeral_kv WHERE key IN (SELECT key FROM ephemeral_kv
    WHERE expires_at < now() ORDER BY expires_at, key LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'ephemeral_kv'; affected := n; RETURN NEXT;

  DELETE FROM rate_buckets WHERE key IN (SELECT key FROM rate_buckets
    WHERE updated_at < now() - interval '30 days' AND (blocked_until IS NULL OR blocked_until < now())
    ORDER BY updated_at, key LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'rate_buckets'; affected := n; RETURN NEXT;

  DELETE FROM cron_runs WHERE id IN (SELECT id FROM cron_runs
    WHERE started_at < now() - interval '90 days' ORDER BY started_at, id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'cron_runs'; affected := n; RETURN NEXT;

  DELETE FROM worker_heartbeats WHERE seen_at < now() - interval '7 days';
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'worker_heartbeats'; affected := n; RETURN NEXT;

  DELETE FROM meta_lifecycle_requests WHERE id IN (SELECT id FROM meta_lifecycle_requests
    WHERE completed_at < now() - interval '180 days' ORDER BY completed_at, id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'meta_lifecycle_requests'; affected := n; RETURN NEXT;

  DELETE FROM meta_lifecycle_requests WHERE id IN (SELECT id FROM meta_lifecycle_requests
    WHERE completed_at IS NULL AND received_at < now() - interval '30 days' ORDER BY received_at, id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'meta_lifecycle_requests.pending'; affected := n; RETURN NEXT;

  -- A redeemed code is kept a day past its expiry, so replaying it still revokes the grant it created.
  DELETE FROM oauth_codes WHERE (workspace_id, id) IN (SELECT workspace_id, id FROM oauth_codes
    WHERE (redeemed_at IS NULL AND expires_at < now()) OR expires_at < now() - interval '1 day'
    ORDER BY expires_at, workspace_id, id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'oauth_codes'; affected := n; RETURN NEXT;

  DELETE FROM oauth_clients WHERE id IN (SELECT c.id FROM oauth_clients c
    WHERE c.last_consented_at IS NULL AND c.created_at < now() - interval '24 hours'
      AND NOT EXISTS (SELECT 1 FROM access_grants g WHERE g.oauth_client_id = c.id)
      AND NOT EXISTS (SELECT 1 FROM oauth_codes o WHERE o.client_id = c.id AND o.expires_at >= now())
    ORDER BY c.created_at, c.id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'oauth_clients'; affected := n; RETURN NEXT;
END $$;
