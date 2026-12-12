SET LOCAL lock_timeout = '5s';

-- ADR-0090: the invitee's email is compared with members' after the same normalization, a link has a page language,
-- a reviewer comment marks whether its session was verified by code, and a reviewer has cookie sessions of its own.
ALTER TABLE review_links ADD COLUMN invitee_email_normalized text, ADD COLUMN language text;
ALTER TABLE review_links ADD CONSTRAINT ck_review_links_invitee_normalized
  CHECK ((invitee_email IS NULL) = (invitee_email_normalized IS NULL)) NOT VALID;
ALTER TABLE review_links VALIDATE CONSTRAINT ck_review_links_invitee_normalized;
ALTER TABLE review_links ADD CONSTRAINT ck_review_links_language
  CHECK (language IS NULL OR language IN ('en','sk','cs')) NOT VALID;
ALTER TABLE review_links VALIDATE CONSTRAINT ck_review_links_language;

ALTER TABLE comments ADD COLUMN reviewer_verified_at timestamptz;
ALTER TABLE comments ADD CONSTRAINT ck_comments_reviewer_verified
  CHECK (reviewer_verified_at IS NULL OR review_link_id IS NOT NULL) NOT VALID;
ALTER TABLE comments VALIDATE CONSTRAINT ck_comments_reviewer_verified;

-- No route has written a reviewer decision yet, so there is nothing to backfill (and decisions are immutable).
ALTER TABLE approval_decisions ADD COLUMN reviewer_email_normalized text;
ALTER TABLE approval_decisions ADD CONSTRAINT ck_decisions_reviewer_normalized
  CHECK ((approver_kind = 'reviewer') = (reviewer_email_normalized IS NOT NULL)) NOT VALID;
ALTER TABLE approval_decisions VALIDATE CONSTRAINT ck_decisions_reviewer_normalized;

CREATE TABLE review_sessions (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  review_link_id uuid NOT NULL,
  token_hash hash32 NOT NULL UNIQUE,
  otp_hash hash32,
  otp_expires_at timestamptz,
  verified_at timestamptz,
  expires_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  FOREIGN KEY (workspace_id, review_link_id) REFERENCES review_links ON DELETE CASCADE,
  CONSTRAINT ck_review_sessions_otp CHECK ((otp_hash IS NULL) = (otp_expires_at IS NULL))
);
CREATE INDEX ix_review_sessions_link ON review_sessions (workspace_id, review_link_id);

ALTER TABLE review_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON review_sessions USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());
GRANT SELECT, INSERT, UPDATE, DELETE ON review_sessions TO kronaut_app;

-- users is self-only for the app, so whether an address belongs to a member of this workspace is asked here.
CREATE FUNCTION workspace_member_email(p_email_normalized text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM memberships m JOIN users u ON u.id = m.user_id
                  WHERE m.workspace_id = app_workspace_id() AND u.email_normalized = p_email_normalized)
$$;
REVOKE ALL ON FUNCTION workspace_member_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION workspace_member_email(text) TO kronaut_app;

-- One member is one vote (ADR-0090): a reviewer's approval is its link creator's vote, and it counts only while the
-- link is unrevoked, the creator can still approve and reach every destination, the invitee is no member, and both
-- the live policy and the request's snapshot allow reviewer approvals for every source. The guard and the server
-- count through this one function.
CREATE FUNCTION approval_qualifying_votes(p_workspace uuid, p_request uuid) RETURNS integer
LANGUAGE plpgsql STABLE AS $$
DECLARE r record; live_self boolean; live_reviewers boolean; allow_self boolean; allow_reviewers boolean;
        requester uuid; n integer;
BEGIN
  SELECT q.post_id, q.policy_snapshot, q.requested_by_user_id, q.requested_by_grant_id INTO r
    FROM public.approval_requests q WHERE q.workspace_id = p_workspace AND q.id = p_request;
  WITH live_brands AS (
    SELECT DISTINCT a.brand_id FROM public.post_destinations d
      JOIN public.social_accounts a ON a.workspace_id = d.workspace_id AND a.id = d.social_account_id
     WHERE d.workspace_id = p_workspace AND d.post_id = r.post_id AND d.state <> 'canceled'
  ), sources AS (
    SELECT brand_id FROM live_brands
    UNION ALL SELECT NULL::uuid WHERE NOT EXISTS (SELECT 1 FROM live_brands)
  )
  SELECT bool_and(coalesce(p.allow_self_approval, false)), bool_and(coalesce(p.allow_reviewer_links, false))
    INTO live_self, live_reviewers
    FROM sources s
    LEFT JOIN LATERAL (
      SELECT q.allow_self_approval, q.allow_reviewer_links FROM public.approval_policies q
       WHERE q.workspace_id = p_workspace AND (q.brand_id = s.brand_id OR q.brand_id IS NULL)
       ORDER BY q.brand_id NULLS LAST LIMIT 1) p ON true;
  allow_self := coalesce(live_self, false)
                AND coalesce(r.policy_snapshot->'allow_self_approval' = 'true'::jsonb, false);
  allow_reviewers := coalesce(live_reviewers, false)
                     AND coalesce(r.policy_snapshot->'allow_reviewer_links' = 'true'::jsonb, false);
  requester := r.requested_by_user_id;
  IF requester IS NULL THEN
    SELECT g.sponsor_user_id INTO requester FROM public.access_grants g
     WHERE g.workspace_id = p_workspace AND g.id = r.requested_by_grant_id;
  END IF;
  WITH votes AS (
    SELECT d.user_id AS voter FROM public.approval_decisions d
     WHERE d.workspace_id = p_workspace AND d.request_id = p_request AND d.decision = 'approve'
       AND d.approver_kind = 'user'
    UNION
    SELECT l.created_by FROM public.approval_decisions d
      JOIN public.review_links l ON l.workspace_id = d.workspace_id AND l.id = d.review_link_id
      JOIN public.memberships m ON m.workspace_id = l.workspace_id AND m.user_id = l.created_by AND m.can_approve
     WHERE allow_reviewers AND d.workspace_id = p_workspace AND d.request_id = p_request
       AND d.decision = 'approve' AND d.approver_kind = 'reviewer' AND l.revoked_at IS NULL
       AND l.can_decide AND NOT public.workspace_member_email(l.invitee_email_normalized)
       AND (m.resource_scope = 'workspace' OR NOT EXISTS (
         SELECT 1 FROM public.approval_request_destinations ard
           JOIN public.post_destinations pd ON pd.workspace_id = ard.workspace_id AND pd.id = ard.destination_id
           JOIN public.social_accounts a ON a.workspace_id = pd.workspace_id AND a.id = pd.social_account_id
          WHERE ard.workspace_id = p_workspace AND ard.request_id = p_request
            AND NOT EXISTS (SELECT 1 FROM public.access_scopes sc
                             WHERE sc.workspace_id = p_workspace AND sc.user_id = l.created_by
                               AND (sc.social_account_id = a.id OR sc.brand_id = a.brand_id
                                    OR sc.location_id = a.location_id))))
  )
  SELECT count(*) INTO n FROM votes WHERE allow_self OR voter IS DISTINCT FROM requester;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION trg_approval_request_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE n integer; policy_min smallint;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.state <> 'open' THEN RAISE EXCEPTION 'requests start open' USING ERRCODE = 'KR001'; END IF;
    IF app_actor() LIKE 'user:%' THEN
      IF NEW.requested_by_user_id IS DISTINCT FROM app_actor_id('user') THEN
        RAISE EXCEPTION 'requested_by must be the acting user' USING ERRCODE = 'KR006';
      END IF;
    ELSIF app_actor() LIKE 'grant:%' THEN
      IF NEW.requested_by_grant_id IS DISTINCT FROM app_actor_id('grant') THEN
        RAISE EXCEPTION 'requested_by must be the acting grant' USING ERRCODE = 'KR006';
      END IF;
    ELSE
      RAISE EXCEPTION 'only a user or grant can open an approval request' USING ERRCODE = 'KR006';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.state IS DISTINCT FROM OLD.state THEN
    IF NOT ((OLD.state = 'open' AND NEW.state IN ('approved','rejected','voided','withdrawn'))
         OR (OLD.state = 'approved' AND NEW.state = 'revoked')) THEN
      RAISE EXCEPTION 'illegal approval transition % -> %', OLD.state, NEW.state USING ERRCODE = 'KR001';
    END IF;
    IF NEW.state IN ('approved','rejected','revoked') AND app_actor() !~ '^(user|reviewer):' THEN
      RAISE EXCEPTION 'only a human or reviewer can decide' USING ERRCODE = 'KR006';
    END IF;
    IF NEW.state = 'approved' THEN
      WITH live_brands AS (
        SELECT DISTINCT a.brand_id FROM public.post_destinations d
          JOIN public.social_accounts a ON a.workspace_id = d.workspace_id AND a.id = d.social_account_id
         WHERE d.workspace_id = NEW.workspace_id AND d.post_id = NEW.post_id AND d.state <> 'canceled'
      ), sources AS (
        SELECT brand_id FROM live_brands
        UNION ALL SELECT NULL::uuid WHERE NOT EXISTS (SELECT 1 FROM live_brands)
      )
      SELECT max(p.required_approvals) FILTER (WHERE p.mode = 'required') INTO policy_min
        FROM sources s
        LEFT JOIN LATERAL (
          SELECT q.mode, q.required_approvals FROM public.approval_policies q
           WHERE q.workspace_id = NEW.workspace_id AND (q.brand_id = s.brand_id OR q.brand_id IS NULL)
           ORDER BY q.brand_id NULLS LAST LIMIT 1) p ON true;
      n := approval_qualifying_votes(NEW.workspace_id, NEW.id);
      IF n < greatest(NEW.required_approvals, policy_min) THEN
        RAISE EXCEPTION 'request has % of % qualifying approvals', n, greatest(NEW.required_approvals, policy_min)
          USING ERRCODE = 'KR004';
      END IF;
    END IF;
    IF NEW.state = 'revoked' AND EXISTS (SELECT 1 FROM public.post_destinations
        WHERE workspace_id = NEW.workspace_id AND approval_request_id = NEW.id AND state <> 'published') THEN
      RAISE EXCEPTION 'unbind destinations before revoking' USING ERRCODE = 'KR004';
    END IF;
  END IF;
  IF (NEW.post_id, NEW.post_version, NEW.content_hash, NEW.policy_snapshot, NEW.required_approvals,
      NEW.requested_by_user_id, NEW.requested_by_grant_id)
     IS DISTINCT FROM (OLD.post_id, OLD.post_version, OLD.content_hash, OLD.policy_snapshot, OLD.required_approvals,
      OLD.requested_by_user_id, OLD.requested_by_grant_id) THEN
    RAISE EXCEPTION 'approval request content is immutable' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;

-- A reviewer decision comes through a deciding link, on a post in that link's set, under the link's own invitee.
CREATE OR REPLACE FUNCTION trg_decision_actor() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT ((NEW.approver_kind = 'user' AND NEW.user_id IS NOT DISTINCT FROM app_actor_id('user'))
       OR (NEW.approver_kind = 'reviewer' AND NEW.review_link_id IS NOT DISTINCT FROM app_actor_id('reviewer'))) THEN
    RAISE EXCEPTION 'decision must come from the acting human or reviewer' USING ERRCODE = 'KR006';
  END IF;
  IF NEW.approver_kind = 'reviewer' AND NOT EXISTS (
      SELECT 1 FROM public.review_links l
        JOIN public.approval_requests r ON r.workspace_id = l.workspace_id AND r.id = NEW.request_id
        JOIN public.review_link_posts p ON p.workspace_id = l.workspace_id AND p.review_link_id = l.id
                                       AND p.post_id = r.post_id
       WHERE l.workspace_id = NEW.workspace_id AND l.id = NEW.review_link_id AND l.can_decide
         AND l.invitee_email_normalized = NEW.reviewer_email_normalized) THEN
    RAISE EXCEPTION 'a reviewer decides through a deciding link, on its posts, as its invitee' USING ERRCODE = 'KR006';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION trg_review_link_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.workspace_id, NEW.id, NEW.created_by, NEW.created_at, NEW.invitee_email, NEW.invitee_email_normalized)
     IS DISTINCT FROM (OLD.workspace_id, OLD.id, OLD.created_by, OLD.created_at, OLD.invitee_email,
                       OLD.invitee_email_normalized) THEN
    RAISE EXCEPTION 'a review link''s creator and invitee are immutable' USING ERRCODE = 'KR005';
  END IF;
  IF OLD.revoked_at IS NOT NULL AND (NEW.revoked_at, NEW.revoked_by) IS DISTINCT FROM (OLD.revoked_at, OLD.revoked_by) THEN
    RAISE EXCEPTION 'a review link can only be revoked, once' USING ERRCODE = 'KR005';
  END IF;
  IF NEW.can_decide AND NOT OLD.can_decide THEN
    RAISE EXCEPTION 'a comment-only review link never becomes a deciding one' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_review_link_guard BEFORE UPDATE ON review_links
  FOR EACH ROW EXECUTE FUNCTION trg_review_link_guard();
