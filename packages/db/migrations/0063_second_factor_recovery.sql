SET LOCAL lock_timeout = '5s';

-- The lock comes first: it waits for a sign-in that is still being written, so that session ends too.
CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine'
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  DELETE FROM sessions;
  INSERT INTO security_events (kind, detail) VALUES ('instance.restored', jsonb_build_object('epoch', e));
  RETURN e;
END $$;

-- p_rp_id has no use until passkeys count as a second factor (ADR-0098).
CREATE FUNCTION second_factor_missing(p_rp_id text)
RETURNS TABLE (user_id uuid, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, u.email FROM users u
   WHERE u.erased_at IS NULL AND u.totp_secret_ciphertext IS NULL
     AND EXISTS (SELECT 1 FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
                  WHERE m.user_id = u.id AND w.deletion_requested_at IS NULL
                    AND (m.role IN ('owner','admin','editor') OR m.can_approve))
   ORDER BY u.email_normalized
$$;

-- False means refused, with nothing changed: someone who knows the password was guessing codes, and a clear would
-- leave the account on that password alone. Ids order the events: each is written under this same row lock, and
-- uuidv7() reads the clock then, so only a clock set back could turn two of them round.
CREATE FUNCTION second_factor_clear(p_user uuid)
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
  DELETE FROM sessions WHERE user_id = p_user;
  INSERT INTO security_events (user_id, kind, detail) VALUES (p_user, 'cli.second_factor_cleared', '{}');
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION second_factor_missing(text), second_factor_clear(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION second_factor_missing(text), second_factor_clear(uuid) TO kronaut_operator;
