SET LOCAL lock_timeout = '5s';

-- Erasing a reviewer (ADR-0107): their address becomes the placeholder of their oldest link, their name goes, and the
-- decisions stay as proof. The placeholder keeps the CHECKs and the one-person-one-vote index valid.
CREATE FUNCTION is_erased_address(p_email text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(lower(p_email) LIKE '%@erased.invalid', false)
$$;

CREATE FUNCTION is_table_owner(p_table oid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT current_user = pg_catalog.pg_get_userbyid(c.relowner) FROM pg_catalog.pg_class c WHERE c.oid = p_table
$$;

CREATE FUNCTION trg_decision_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE erasable text[] := ARRAY['reviewer_email', 'reviewer_email_normalized'];
BEGIN
  IF public.is_table_owner(TG_RELID) AND OLD.approver_kind = 'reviewer'
     AND NOT public.is_erased_address(OLD.reviewer_email_normalized)
     AND public.is_erased_address(NEW.reviewer_email_normalized)
     AND NEW.reviewer_email = NEW.reviewer_email_normalized
     AND to_jsonb(NEW) - erasable = to_jsonb(OLD) - erasable THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '% is immutable', TG_TABLE_NAME USING ERRCODE = 'KR005';
END $$;
DROP TRIGGER trg_decision_immutable ON approval_decisions;
CREATE TRIGGER trg_decision_immutable BEFORE UPDATE ON approval_decisions
  FOR EACH ROW EXECUTE FUNCTION trg_decision_guard();

CREATE OR REPLACE FUNCTION trg_review_link_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.created_by IS DISTINCT FROM app_actor_id('user') THEN
    RAISE EXCEPTION 'a review link is made by the acting member' USING ERRCODE = 'KR006';
  END IF;
  IF NEW.revoked_at IS NOT NULL OR NEW.revoked_by IS NOT NULL THEN
    RAISE EXCEPTION 'a review link is made unrevoked' USING ERRCODE = 'KR005';
  END IF;
  IF public.is_erased_address(NEW.invitee_email_normalized) THEN
    RAISE EXCEPTION 'a review link is not made for an erased reviewer' USING ERRCODE = 'KR005';
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION trg_review_link_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE erasable text[] := ARRAY['invitee_email', 'invitee_email_normalized', 'invitee_name', 'updated_at'];
BEGIN
  IF public.is_table_owner(TG_RELID) AND OLD.revoked_at IS NOT NULL
     AND NOT public.is_erased_address(OLD.invitee_email_normalized)
     AND public.is_erased_address(NEW.invitee_email_normalized)
     AND NEW.invitee_email = NEW.invitee_email_normalized AND NEW.invitee_name IS NULL
     AND to_jsonb(NEW) - erasable = to_jsonb(OLD) - erasable THEN
    RETURN NEW;
  END IF;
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

-- Returns the links it erased, oldest first; none when the address has no link here.
CREATE FUNCTION erase_reviewer(p_email_normalized text)
RETURNS uuid[]
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE ws uuid := app_workspace_id(); links uuid[]; placeholder text;
BEGIN
  IF ws IS NULL OR app_actor_id('user') IS NULL THEN
    RAISE EXCEPTION 'only a member can erase a reviewer of their workspace' USING ERRCODE = 'KR006';
  END IF;
  IF p_email_normalized IS NULL OR is_erased_address(p_email_normalized) THEN RETURN '{}'; END IF;
  PERFORM 1 FROM review_links l WHERE l.workspace_id = ws AND l.invitee_email_normalized = p_email_normalized
    ORDER BY l.id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM review_links l
              WHERE l.workspace_id = ws AND l.invitee_email_normalized = p_email_normalized AND l.revoked_at IS NULL) THEN
    RAISE EXCEPTION 'a review link to this address is not revoked' USING ERRCODE = 'KR001';
  END IF;
  SELECT coalesce(array_agg(l.id ORDER BY l.created_at, l.id), '{}') INTO links FROM review_links l
   WHERE l.workspace_id = ws AND l.invitee_email_normalized = p_email_normalized;
  IF links = '{}' THEN RETURN links; END IF;
  placeholder := 'erased-' || links[1] || '@erased.invalid';

  UPDATE approval_decisions SET reviewer_email = placeholder, reviewer_email_normalized = placeholder
   WHERE workspace_id = ws AND review_link_id = ANY (links);
  UPDATE comments SET author_name = NULL, author_email = CASE WHEN author_email IS NULL THEN NULL ELSE placeholder END
   WHERE workspace_id = ws AND review_link_id = ANY (links);
  DELETE FROM review_sessions WHERE workspace_id = ws AND review_link_id = ANY (links);
  DELETE FROM idempotency_keys
   WHERE workspace_id = ws AND actor_key IN (SELECT 'reviewer:' || l FROM unnest(links) l);
  UPDATE review_links SET invitee_email = placeholder, invitee_email_normalized = placeholder, invitee_name = NULL
   WHERE workspace_id = ws AND id = ANY (links);
  RETURN links;
END $$;
REVOKE ALL ON FUNCTION erase_reviewer(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION erase_reviewer(text) TO kronaut_app;
