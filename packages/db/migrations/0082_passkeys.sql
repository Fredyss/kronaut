SET LOCAL lock_timeout = '5s';

CREATE TABLE user_passkeys (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  credential_id bytea NOT NULL UNIQUE CHECK (octet_length(credential_id) BETWEEN 1 AND 1023),
  public_key bytea NOT NULL CHECK (octet_length(public_key) BETWEEN 1 AND 4096),
  algorithm integer NOT NULL,
  rp_id text NOT NULL CHECK (length(rp_id) BETWEEN 1 AND 253),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  sign_count bigint NOT NULL DEFAULT 0 CHECK (sign_count >= 0),
  synced boolean NOT NULL,
  backed_up boolean NOT NULL,
  transports text[] NOT NULL DEFAULT '{}' CHECK (cardinality(transports) <= 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  CHECK (synced OR NOT backed_up)
);

CREATE INDEX ix_user_passkeys_user ON user_passkeys (user_id);

ALTER TABLE user_passkeys ENABLE ROW LEVEL SECURITY;

CREATE POLICY self_only ON user_passkeys TO kronaut_app
  USING (user_id = app_actor_id('user')) WITH CHECK (user_id = app_actor_id('user'));

GRANT SELECT, INSERT, DELETE, UPDATE (name, sign_count, backed_up, last_used_at) ON user_passkeys TO kronaut_app;

-- Before the actor is known: the caller holds only the id that the person's device sent.
CREATE FUNCTION auth_lookup_passkey(p_credential_id bytea)
RETURNS TABLE (user_id uuid, public_key bytea)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT p.user_id, p.public_key FROM user_passkeys p JOIN users u ON u.id = p.user_id
   WHERE p.credential_id = p_credential_id AND u.erased_at IS NULL
$$;

CREATE FUNCTION auth_login_lookup(p_email_normalized text, p_rp_id text)
RETURNS TABLE (user_id uuid, password_hash text, second_factor text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, u.password_hash,
         CASE WHEN (u.totp_secret_ciphertext IS NOT NULL AND u.totp_off_at IS NULL)
                OR EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id AND p.rp_id = p_rp_id) THEN 'working'
              WHEN u.totp_secret_ciphertext IS NOT NULL
                OR EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id) THEN 'stuck'
              ELSE 'none' END
    FROM users u
   WHERE u.email_normalized = p_email_normalized AND u.erased_at IS NULL
$$;

-- Only a server from before this migration still calls this one. It knows no passkeys, so the password alone would
-- open an account that has nothing else: without a hash it refuses the sign-in.
CREATE OR REPLACE FUNCTION auth_login_lookup(p_email_normalized text)
RETURNS TABLE (user_id uuid, password_hash text, totp_enabled boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id,
         CASE WHEN u.totp_secret_ciphertext IS NULL
               AND EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id) THEN NULL
              ELSE u.password_hash END,
         u.totp_secret_ciphertext IS NOT NULL
    FROM users u
   WHERE u.email_normalized = p_email_normalized AND u.erased_at IS NULL
$$;

CREATE OR REPLACE FUNCTION second_factor_missing(p_rp_id text)
RETURNS TABLE (user_id uuid, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, u.email FROM users u
   WHERE u.erased_at IS NULL AND (u.totp_secret_ciphertext IS NULL OR u.totp_off_at IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id AND p.rp_id = p_rp_id)
     AND EXISTS (SELECT 1 FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
                  WHERE m.user_id = u.id AND w.deletion_requested_at IS NULL
                    AND (m.role IN ('owner','admin','editor') OR m.can_approve))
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
  UPDATE users SET totp_secret_ciphertext = NULL, totp_nonce = NULL, totp_wrapped_dek = NULL, totp_kek_version = NULL,
         totp_last_step = NULL, totp_failures = 0, recovery_failures = 0, totp_off_at = NULL, recovery_off_at = NULL
   WHERE id = p_user;
  DELETE FROM user_recovery_codes WHERE user_id = p_user;
  DELETE FROM user_passkeys WHERE user_id = p_user;
  DELETE FROM sessions WHERE user_id = p_user;
  INSERT INTO security_events (user_id, kind, detail) VALUES (p_user, 'cli.second_factor_cleared', '{}');
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION auth_lookup_passkey(bytea), auth_login_lookup(text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION auth_lookup_passkey(bytea), auth_login_lookup(text, text) TO kronaut_app;
