CREATE INDEX CONCURRENTLY ix_access_grants_oauth_client ON access_grants (oauth_client_id, workspace_id, sponsor_user_id)
  WHERE oauth_client_id IS NOT NULL;
