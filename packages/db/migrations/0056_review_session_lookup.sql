SET LOCAL lock_timeout = '5s';

-- ADR-0090: a reviewer's cookie is looked up before the workspace is known, and only while its session, its link's
-- life and its link's revocation all allow it.
CREATE FUNCTION auth_lookup_review_session(p_hash bytea)
RETURNS TABLE (workspace_id uuid, session_id uuid, review_link_id uuid, verified_at timestamptz,
               expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT s.workspace_id, s.id, s.review_link_id, s.verified_at, s.expires_at
    FROM review_sessions s
    JOIN review_links l ON l.workspace_id = s.workspace_id AND l.id = s.review_link_id
   WHERE s.token_hash = p_hash AND s.expires_at > now() AND l.revoked_at IS NULL AND l.expires_at > now()
$$;
REVOKE ALL ON FUNCTION auth_lookup_review_session(bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_lookup_review_session(bytea) TO kronaut_app;

-- A reviewer writes only its own link's sessions, and a session never moves to another link or outlives it.
CREATE FUNCTION trg_review_session_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.review_link_id IS DISTINCT FROM app_actor_id('reviewer') THEN
    RAISE EXCEPTION 'a review session is written by its own link''s reviewer' USING ERRCODE = 'KR006';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.workspace_id, NEW.id, NEW.review_link_id, NEW.token_hash, NEW.expires_at, NEW.created_at)
     IS DISTINCT FROM (OLD.workspace_id, OLD.id, OLD.review_link_id, OLD.token_hash, OLD.expires_at, OLD.created_at) THEN
    RAISE EXCEPTION 'a review session''s link, token and end are immutable' USING ERRCODE = 'KR005';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.review_links l
                  WHERE l.workspace_id = NEW.workspace_id AND l.id = NEW.review_link_id
                    AND l.revoked_at IS NULL AND NEW.expires_at <= l.expires_at) THEN
    RAISE EXCEPTION 'a review session lives inside an unrevoked link' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_review_session_guard BEFORE INSERT OR UPDATE ON review_sessions
  FOR EACH ROW EXECUTE FUNCTION trg_review_session_guard();
