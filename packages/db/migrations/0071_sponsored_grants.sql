-- The keys and agents a person answers for, over all their workspaces, so they can check them after a sign-in change
-- (ADR-0098). An OAuth grant counts as gone once no token of it works any more (ADR-0088).
-- A workspace closed for deletion counts too, because its keys work again if it is reopened; nobody gets in to revoke
-- them until then (ADR-0113). So does one that waits for its confirmation after a restore (ADR-0111).
CREATE FUNCTION auth_sponsored_grants(p_user uuid)
RETURNS TABLE (workspace_id uuid, workspace_name text, can_revoke boolean, id uuid, kind text, name text,
               client_host text, redirect_origin text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF p_user IS NULL OR p_user IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'only the acting user can list the grants they sponsor' USING ERRCODE = 'KR006';
  END IF;
  RETURN QUERY
  SELECT w.id, w.name, m.role IN ('owner','admin') AND m.resource_scope = 'workspace' AND w.deletion_requested_at IS NULL,
         g.id, g.kind, g.name,
         g.oauth_client_host, g.oauth_redirect_origin, g.created_at
    FROM memberships m
    JOIN workspaces w ON w.id = m.workspace_id
    JOIN access_grants g ON g.workspace_id = m.workspace_id AND g.sponsor_user_id = m.user_id
   WHERE m.user_id = p_user AND g.kind IN ('api_key','oauth') AND g.revoked_at IS NULL
     AND (g.expires_at IS NULL OR g.expires_at > now())
     AND (g.kind = 'api_key' OR EXISTS (SELECT 1 FROM grant_tokens t
           WHERE t.workspace_id = g.workspace_id AND t.grant_id = g.id
             AND t.used_at IS NULL AND t.revoked_at IS NULL AND t.expires_at > now()))
   ORDER BY w.name, w.id, g.id DESC;
END $$;

REVOKE ALL ON FUNCTION auth_sponsored_grants(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION auth_sponsored_grants(uuid) TO kronaut_app;
