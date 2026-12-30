SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION second_factor_missing(p_rp_id text)
RETURNS TABLE (user_id uuid, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.id, u.email FROM users u
   WHERE u.erased_at IS NULL AND (u.totp_secret_ciphertext IS NULL OR u.totp_off_at IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM user_passkeys p WHERE p.user_id = u.id AND p.rp_id = p_rp_id)
     AND EXISTS (SELECT 1 FROM memberships m JOIN workspaces w ON w.id = m.workspace_id
                  WHERE m.user_id = u.id
                    AND (m.role = 'owner'
                         OR w.deletion_requested_at IS NULL
                            AND (m.role IN ('admin','editor') OR m.can_approve)))
   ORDER BY u.email_normalized
$$;
