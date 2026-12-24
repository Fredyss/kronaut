CREATE UNIQUE INDEX CONCURRENTLY ux_access_grants_assistant ON access_grants (workspace_id, sponsor_user_id)
  WHERE kind = 'internal_ai' AND revoked_at IS NULL;
