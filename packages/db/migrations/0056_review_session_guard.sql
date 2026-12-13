SET LOCAL lock_timeout = '5s';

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
