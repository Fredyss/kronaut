SET LOCAL lock_timeout = '5s';

-- ADR-0090: a link is made and revoked by the acting member, never by a key or a reviewer, and its post set never
-- grows. A link is made unrevoked, with created_at at the start of the transaction that makes it, so the set can be
-- filled in that transaction only: created_at is frozen by trg_review_link_guard.
CREATE FUNCTION trg_review_link_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.created_by IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'a review link is made by the acting member' USING ERRCODE = 'KR006';
  END IF;
  IF NEW.revoked_at IS NOT NULL OR NEW.revoked_by IS NOT NULL THEN
    RAISE EXCEPTION 'a review link is made unrevoked' USING ERRCODE = 'KR005';
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_review_link_insert BEFORE INSERT ON review_links
  FOR EACH ROW EXECUTE FUNCTION trg_review_link_insert();

CREATE OR REPLACE FUNCTION trg_review_link_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.workspace_id, NEW.id, NEW.created_by, NEW.created_at, NEW.invitee_email, NEW.invitee_email_normalized)
     IS DISTINCT FROM (OLD.workspace_id, OLD.id, OLD.created_by, OLD.created_at, OLD.invitee_email,
                       OLD.invitee_email_normalized) THEN
    RAISE EXCEPTION 'a review link''s creator and invitee are immutable' USING ERRCODE = 'KR005';
  END IF;
  IF OLD.revoked_at IS NOT NULL AND (NEW.revoked_at, NEW.revoked_by) IS DISTINCT FROM (OLD.revoked_at, OLD.revoked_by) THEN
    RAISE EXCEPTION 'a review link can only be revoked, once' USING ERRCODE = 'KR005';
  END IF;
  IF NEW.revoked_at IS NULL AND NEW.revoked_by IS NOT NULL THEN
    RAISE EXCEPTION 'an unrevoked review link has no revoker' USING ERRCODE = 'KR005';
  END IF;
  IF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL AND NEW.revoked_by IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'a review link is revoked by the acting member' USING ERRCODE = 'KR006';
  END IF;
  IF NEW.can_decide AND NOT OLD.can_decide THEN
    RAISE EXCEPTION 'a comment-only review link never becomes a deciding one' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION trg_review_link_posts_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'a review link''s posts are immutable' USING ERRCODE = 'KR005';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.review_links l
                  WHERE l.workspace_id = NEW.workspace_id AND l.id = NEW.review_link_id AND l.created_at = now()
                    AND l.created_by IS NOT DISTINCT FROM app_actor_id('user')) THEN
    RAISE EXCEPTION 'a review link''s posts are set by its creator when it is made' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_review_link_posts_guard BEFORE INSERT OR UPDATE ON review_link_posts
  FOR EACH ROW EXECUTE FUNCTION trg_review_link_posts_guard();
