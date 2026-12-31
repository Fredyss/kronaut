SET LOCAL lock_timeout = '5s';

-- The secret of an authenticator app, sealed with the person's id as both ids it is bound to (ADR-0109). Only the
-- broker reads and adds them; users.totp_seed_id says which one counts.
CREATE TABLE user_totp_seeds (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  ciphertext bytea NOT NULL, nonce bytea NOT NULL, wrapped_dek bytea NOT NULL, kek_version smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

ALTER TABLE user_totp_seeds ENABLE ROW LEVEL SECURITY;
CREATE POLICY self_only ON user_totp_seeds TO kronaut_broker
  USING (user_id = app_actor_id('user')) WITH CHECK (user_id = app_actor_id('user'));
GRANT SELECT, INSERT ON user_totp_seeds TO kronaut_broker;

ALTER TABLE users ADD COLUMN totp_seed_id uuid;

INSERT INTO user_totp_seeds (user_id, ciphertext, nonce, wrapped_dek, kek_version)
SELECT id, totp_secret_ciphertext, totp_nonce, totp_wrapped_dek, totp_kek_version FROM users
 WHERE totp_secret_ciphertext IS NOT NULL;

UPDATE users u SET totp_seed_id = s.id, totp_secret_ciphertext = NULL, totp_nonce = NULL, totp_wrapped_dek = NULL,
       totp_kek_version = NULL
  FROM user_totp_seeds s WHERE s.user_id = u.id;

ALTER TABLE users ADD CONSTRAINT fk_users_totp_seed FOREIGN KEY (id, totp_seed_id) REFERENCES user_totp_seeds NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT fk_users_totp_seed;

-- A server from before this migration would see no authenticator app and let the password alone in. Without the right
-- to read the old columns it can't sign anyone in at all.
REVOKE SELECT, UPDATE ON users FROM kronaut_app;
GRANT SELECT (id, email, email_normalized, display_name, password_hash, totp_seed_id, totp_last_step, totp_failures,
              recovery_failures, totp_off_at, recovery_off_at, ui_locale, display_timezone, created_at, updated_at,
              erased_at),
      UPDATE (email, email_normalized, display_name, password_hash, totp_seed_id, totp_last_step, totp_failures,
              recovery_failures, totp_off_at, recovery_off_at, ui_locale, display_timezone, erased_at)
   ON users TO kronaut_app;
DROP FUNCTION auth_login_lookup(text);

CREATE OR REPLACE FUNCTION auth_login_lookup(p_email_normalized text, p_rp_id text)
RETURNS TABLE (user_id uuid, password_hash text, second_factor text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, u.password_hash,
         CASE WHEN (u.totp_seed_id IS NOT NULL AND u.totp_off_at IS NULL)
                OR EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id AND p.rp_id = p_rp_id) THEN 'working'
              WHEN u.totp_seed_id IS NOT NULL
                OR EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id) THEN 'stuck'
              ELSE 'none' END
    FROM users u
   WHERE u.email_normalized = p_email_normalized AND u.erased_at IS NULL
$$;

CREATE OR REPLACE FUNCTION second_factor_missing(p_rp_id text)
RETURNS TABLE (user_id uuid, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, u.email FROM users u
   WHERE u.erased_at IS NULL AND (u.totp_seed_id IS NULL OR u.totp_off_at IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id AND p.rp_id = p_rp_id)
     AND EXISTS (SELECT 1 FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
                  WHERE m.user_id = u.id
                    AND (m.role = 'owner'
                         OR w.deletion_requested_at IS NULL
                            AND (m.role IN ('admin','editor') OR m.can_approve)))
   ORDER BY u.email_normalized
$$;

CREATE OR REPLACE FUNCTION second_factor_clear(p_user uuid)
RETURNS boolean
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  person users;
  last_wrong uuid;
  last_password uuid;
BEGIN
  SELECT * INTO person FROM users WHERE id = p_user AND erased_at IS NULL FOR NO KEY UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'user missing' USING ERRCODE = 'P0002'; END IF;
  IF greatest(person.totp_failures, person.recovery_failures) >= 5
     OR person.totp_off_at IS NOT NULL OR person.recovery_off_at IS NOT NULL THEN
    SELECT id INTO last_wrong FROM security_events
     WHERE user_id = p_user AND kind = 'auth.code_failed' ORDER BY id DESC LIMIT 1;
    SELECT id INTO last_password FROM security_events
     WHERE user_id = p_user AND kind IN ('user.password_changed','user.password_reset') ORDER BY id DESC LIMIT 1;
    IF last_password IS NULL OR last_wrong > last_password THEN RETURN false; END IF;
  END IF;
  UPDATE users SET totp_seed_id = NULL, totp_last_step = NULL, totp_failures = 0, recovery_failures = 0,
         totp_off_at = NULL, recovery_off_at = NULL
   WHERE id = p_user;
  DELETE FROM user_totp_seeds WHERE user_id = p_user;
  DELETE FROM user_recovery_codes WHERE user_id = p_user;
  DELETE FROM user_passkeys WHERE user_id = p_user;
  DELETE FROM sessions WHERE user_id = p_user;
  INSERT INTO security_events (user_id, kind, detail) VALUES (p_user, 'cli.second_factor_cleared', '{}');
  RETURN true;
END $$;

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

  -- Replaced, removed or never confirmed. A setup lives 10 minutes, so none of them is still on its way.
  DELETE FROM user_totp_seeds WHERE (user_id, id) IN (SELECT s.user_id, s.id FROM user_totp_seeds s
    WHERE s.created_at < now() - interval '1 day'
      AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = s.user_id AND u.totp_seed_id = s.id)
    ORDER BY s.created_at, s.id LIMIT lim);
  GET DIAGNOSTICS n = ROW_COUNT; relation := 'user_totp_seeds'; affected := n; RETURN NEXT;
END $$;
