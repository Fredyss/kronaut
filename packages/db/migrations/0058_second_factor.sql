SET LOCAL lock_timeout = '5s';

ALTER TABLE sessions
  ADD COLUMN opened_with text NOT NULL DEFAULT 'password',
  ADD COLUMN enrol_until timestamptz;
ALTER TABLE sessions ADD CONSTRAINT ck_sessions_opened_with
  CHECK (opened_with IN ('password','totp','recovery_code','passkey')) NOT VALID;
ALTER TABLE sessions VALIDATE CONSTRAINT ck_sessions_opened_with;

GRANT UPDATE (opened_with, enrol_until) ON sessions TO kronaut_app;

ALTER TABLE users
  ADD COLUMN totp_failures integer NOT NULL DEFAULT 0,
  ADD COLUMN recovery_failures integer NOT NULL DEFAULT 0,
  ADD COLUMN totp_off_at timestamptz,
  ADD COLUMN recovery_off_at timestamptz;

GRANT UPDATE (totp_failures, recovery_failures, totp_off_at, recovery_off_at) ON users TO kronaut_app;

CREATE TABLE user_recovery_codes (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  code_hash hash32 NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  used_at timestamptz,
  UNIQUE (user_id, code_hash)
);

ALTER TABLE user_recovery_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY self_only ON user_recovery_codes TO kronaut_app
  USING (user_id = app_actor_id('user')) WITH CHECK (user_id = app_actor_id('user'));

GRANT SELECT, INSERT, DELETE, UPDATE (used_at) ON user_recovery_codes TO kronaut_app;

DROP FUNCTION auth_lookup_session(bytea);

CREATE FUNCTION auth_lookup_session(p_hash bytea)
RETURNS TABLE (session_id uuid, user_id uuid, expires_at timestamptz, idle_expires_at timestamptz,
               reauthenticated_at timestamptz, opened_with text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT s.id, s.user_id, s.expires_at, s.idle_expires_at, s.reauthenticated_at, s.opened_with
    FROM sessions s JOIN users u ON u.id = s.user_id
   WHERE s.token_hash = p_hash AND s.expires_at > now() AND s.idle_expires_at > now() AND u.erased_at IS NULL
$$;

REVOKE ALL ON FUNCTION auth_lookup_session(bytea) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION auth_lookup_session(bytea) TO kronaut_app;
