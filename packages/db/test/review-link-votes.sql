-- Review link votes (ADR-0090, REV-04, REV-05, REV-08): a reviewer's approval is its link creator's vote, one member
-- is one vote, and it counts only while the link, the creator, the invitee and the policy still allow it.

BEGIN;

CREATE FUNCTION pg_temp.must(label text, ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL %', label; END IF;
END $$;

CREATE FUNCTION pg_temp.votes(request uuid) RETURNS integer LANGUAGE sql AS $$
  SELECT approval_qualifying_votes('01900000-0000-7000-8000-000000000501', request)
$$;

CREATE FUNCTION pg_temp.decide_as(link uuid, request uuid, email text) RETURNS void LANGUAGE sql AS $$
  INSERT INTO approval_decisions (workspace_id, request_id, decision, approver_kind, review_link_id, reviewer_email,
                                  reviewer_email_normalized, otp_verified_at)
  VALUES (app_workspace_id(), request, 'reject', 'reviewer', link, email, email, now())
$$;
CREATE FUNCTION pg_temp.refused(label text, link uuid, request uuid, email text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('app.actor', 'reviewer:' || link, true);
  BEGIN
    PERFORM pg_temp.decide_as(link, request, email);
  EXCEPTION WHEN SQLSTATE 'KR006' THEN RETURN;
  END;
  RAISE EXCEPTION 'FAIL %', label;
END $$;

CREATE FUNCTION pg_temp.frozen(label text, stmt text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE stmt;
  EXCEPTION WHEN SQLSTATE 'KR005' THEN RETURN;
  END;
  RAISE EXCEPTION 'FAIL %', label;
END $$;

SET session_replication_role = replica;
INSERT INTO organizations (id, name) VALUES ('01900000-0000-7000-8000-000000000510', 'Votes Org');
INSERT INTO workspaces (id, organization_id, name, slug, timezone)
VALUES ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-000000000510',
        'Votes', 'votes', 'Europe/Bratislava');
INSERT INTO users (id, email, email_normalized, display_name, password_hash)
SELECT ('01900000-0000-7000-8000-0000000005a' || n)::uuid, e, e, 'User ' || n, 'h'
  FROM (VALUES (0, 'q@x'), (1, 'a@x'), (2, 'b@x'), (3, 'f@x'), (4, 'c@x'), (5, 'g@x'), (6, 'member@x')) t(n, e);
INSERT INTO memberships (workspace_id, user_id, role, can_approve, resource_scope)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000005a' || n)::uuid, r, ok, sc
  FROM (VALUES (0, 'owner', true, 'workspace'), (1, 'editor', true, 'workspace'), (2, 'editor', true, 'workspace'),
               (3, 'editor', false, 'workspace'), (4, 'editor', true, 'restricted'),
               (5, 'editor', true, 'restricted'), (6, 'viewer', false, 'workspace')) t(n, r, ok, sc);
INSERT INTO brands (workspace_id, id, name, slug)
VALUES ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005e1', 'Client', 'client');
INSERT INTO access_scopes (workspace_id, user_id, brand_id)
VALUES ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005a5',
        '01900000-0000-7000-8000-0000000005e1');
INSERT INTO access_grants (workspace_id, id, kind, name, sponsor_user_id, scopes)
VALUES ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005b1', 'api_key', 'Agent',
        '01900000-0000-7000-8000-0000000005a1', ARRAY['posts:submit']);
INSERT INTO review_links (workspace_id, id, token_hash, invitee_email, invitee_email_normalized, can_decide,
                          expires_at, created_by, revoked_at)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000005c' || n)::uuid,
       decode(repeat('c' || n, 32), 'hex'), e, lower(btrim(e)), true, now() + interval '7 days',
       ('01900000-0000-7000-8000-0000000005a' || creator)::uuid, revoked
  FROM (VALUES ('1', 'r-a@x', 1, NULL::timestamptz), ('2', 'r1@x', 2, NULL), ('3', 'r2@x', 2, NULL),
               ('4', 'r-f@x', 3, NULL), ('5', 'r-c@x', 4, NULL), ('6', 'r-g@x', 5, NULL), ('7', 'member@x', 2, NULL),
               ('8', 'r-rev@x', 2, now()), ('9', ' R1@X', 1, NULL), ('a', 'r3@x', 2, NULL)) t(n, e, creator, revoked);
INSERT INTO approval_policies (workspace_id, brand_id, mode, required_approvals, allow_self_approval,
                               allow_reviewer_links)
VALUES ('01900000-0000-7000-8000-000000000501', NULL, 'required', 1, false, true);
INSERT INTO posts (workspace_id, id, origin)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000006' || lpad(n::text, 2, '0'))::uuid,
       'ui'
  FROM generate_series(1, 12) n;
INSERT INTO post_revisions (workspace_id, post_id, post_version, snapshot, snapshot_v, content_hash, content_hash_v,
                            reason)
SELECT workspace_id, id, 1, '{}', 1, decode(repeat('ab', 32), 'hex'), 1, 'submit' FROM posts
 WHERE workspace_id = '01900000-0000-7000-8000-000000000501';
INSERT INTO social_accounts (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind,
                             display_name, brand_id)
VALUES ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005d1', 'bluesky',
        '01900000-0000-7000-8000-0000000005f1', 'did:client', 'profile', 'Client',
        '01900000-0000-7000-8000-0000000005e1');
INSERT INTO post_destinations (workspace_id, id, post_id, variant_id, social_account_id, provider, publish_type,
                               selection_source, account_label)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000008' || n)::uuid,
       ('01900000-0000-7000-8000-0000000006' || n)::uuid, ('01900000-0000-7000-8000-0000000006' || n)::uuid,
       '01900000-0000-7000-8000-0000000005d1', 'bluesky', 'post', 'manual', 'Client'
  FROM (VALUES ('10'), ('11')) t(n);
INSERT INTO approval_requests (workspace_id, id, post_id, post_version, content_hash, content_hash_v,
                               policy_snapshot, required_approvals, requested_by_user_id, requested_by_grant_id)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000007' || n)::uuid,
       ('01900000-0000-7000-8000-0000000006' || n)::uuid, 1, decode(repeat('ab', 32), 'hex'), 1, snap::jsonb, req,
       CASE WHEN by_grant THEN NULL ELSE ('01900000-0000-7000-8000-0000000005a' || requester)::uuid END,
       CASE WHEN by_grant THEN '01900000-0000-7000-8000-0000000005b1'::uuid END
  FROM (VALUES ('01', 2, 0, false), ('02', 1, 0, false), ('03', 2, 0, false), ('04', 1, 1, false),
               ('05', 1, 0, true), ('06', 1, 0, false), ('07', 1, 0, false), ('08', 1, 0, false),
               ('09', 1, 0, false), ('10', 1, 0, false), ('11', 1, 0, false), ('12', 1, 0, false))
       t(n, req, requester, by_grant),
       LATERAL (SELECT CASE n WHEN '09' THEN '{}' ELSE '{"allow_reviewer_links": true}' END AS snap) s;
INSERT INTO approval_request_destinations (workspace_id, request_id, destination_id, content_hash, schedule_bound)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000007' || n)::uuid,
       ('01900000-0000-7000-8000-0000000008' || n)::uuid, decode(repeat('ab', 32), 'hex'), false
  FROM (VALUES ('10'), ('11')) t(n);
INSERT INTO approval_decisions (workspace_id, request_id, decision, approver_kind, user_id, session_reauth_at)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000007' || n)::uuid, 'approve',
       'user', '01900000-0000-7000-8000-0000000005a2', now()
  FROM (VALUES ('01'), ('03')) t(n);
INSERT INTO approval_decisions (workspace_id, request_id, decision, approver_kind, review_link_id, reviewer_email,
                                reviewer_email_normalized, otp_verified_at)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000007' || n)::uuid, 'approve',
       'reviewer', l.id, l.invitee_email, l.invitee_email_normalized, now()
  FROM (VALUES ('01', 2), ('02', 2), ('02', 3), ('03', 1), ('04', 1), ('05', 1), ('06', 8), ('07', 4), ('08', 7),
               ('09', 2), ('10', 5), ('11', 6), ('12', 2)) t(n, link)
  JOIN review_links l ON l.id = ('01900000-0000-7000-8000-0000000005c' || link)::uuid;
INSERT INTO review_link_posts (workspace_id, review_link_id, post_id) VALUES
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005c9',
   '01900000-0000-7000-8000-000000000602'),
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005c2',
   '01900000-0000-7000-8000-000000000612');
UPDATE review_links SET can_decide = false WHERE id = '01900000-0000-7000-8000-0000000005ca';
INSERT INTO review_link_posts (workspace_id, review_link_id, post_id)
VALUES ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005ca',
        '01900000-0000-7000-8000-000000000612');
-- Post 13 spans a brand that turns reviewer approvals off; post 14 sits in a brand that allows self-approval.
INSERT INTO brands (workspace_id, id, name, slug) VALUES
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005e2', 'No reviewers', 'no-reviewers'),
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005e3', 'Solo', 'solo');
INSERT INTO approval_policies (workspace_id, brand_id, mode, required_approvals, allow_self_approval,
                               allow_reviewer_links) VALUES
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005e2', 'required', 1, false, false),
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-0000000005e3', 'required', 1, true, true);
INSERT INTO social_accounts (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind,
                             display_name, brand_id)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000005d' || n)::uuid, 'bluesky',
       '01900000-0000-7000-8000-0000000005f1', 'did:brand-' || n, 'profile', 'Brand ' || n,
       ('01900000-0000-7000-8000-0000000005e' || n)::uuid
  FROM generate_series(2, 3) n;
INSERT INTO posts (workspace_id, id, origin) VALUES
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-000000000613', 'ui'),
  ('01900000-0000-7000-8000-000000000501', '01900000-0000-7000-8000-000000000614', 'ui');
INSERT INTO post_destinations (workspace_id, id, post_id, variant_id, social_account_id, provider, publish_type,
                               selection_source, account_label)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000008' || d)::uuid,
       ('01900000-0000-7000-8000-0000000006' || p)::uuid, ('01900000-0000-7000-8000-0000000006' || p)::uuid,
       ('01900000-0000-7000-8000-0000000005d' || a)::uuid, 'bluesky', 'post', 'manual', 'Brand'
  FROM (VALUES ('13', '13', '1'), ('31', '13', '2'), ('14', '14', '3')) t(d, p, a);
INSERT INTO approval_requests (workspace_id, id, post_id, post_version, content_hash, content_hash_v,
                               policy_snapshot, required_approvals, requested_by_user_id)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000007' || n)::uuid,
       ('01900000-0000-7000-8000-0000000006' || n)::uuid, 1, decode(repeat('ab', 32), 'hex'), 1, snap::jsonb, 1,
       ('01900000-0000-7000-8000-0000000005a' || requester)::uuid
  FROM (VALUES ('13', 0, '{"allow_reviewer_links": true}'),
               ('14', 2, '{"allow_reviewer_links": true, "allow_self_approval": true}')) t(n, requester, snap);
INSERT INTO approval_decisions (workspace_id, request_id, decision, approver_kind, review_link_id, reviewer_email,
                                reviewer_email_normalized, otp_verified_at)
SELECT '01900000-0000-7000-8000-000000000501', ('01900000-0000-7000-8000-0000000007' || n)::uuid, 'approve',
       'reviewer', l.id, l.invitee_email, l.invitee_email_normalized, now()
  FROM (VALUES ('13'), ('14')) t(n)
  JOIN review_links l ON l.id = '01900000-0000-7000-8000-0000000005c2';
SET session_replication_role = origin;

SET ROLE kronaut_app;
SELECT set_config('app.workspace_id', '01900000-0000-7000-8000-000000000501', true);
SELECT set_config('app.actor', 'user:01900000-0000-7000-8000-0000000005a0', true);

SELECT pg_temp.must('REV-08 a member''s own approval and one through their link are one vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000701') = 1);
DO $$
BEGIN
  UPDATE approval_requests SET state = 'approved', resolved_at = now()
   WHERE id = '01900000-0000-7000-8000-000000000701';
  RAISE EXCEPTION 'FAIL REV-08 one member met a two-approval policy alone';
EXCEPTION WHEN SQLSTATE 'KR004' THEN NULL;
END $$;
SELECT pg_temp.must('REV-08 two links of one member to two addresses are one vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000702') = 1);
SELECT pg_temp.must('REV-08 a member and another member''s link are two votes',
                    pg_temp.votes('01900000-0000-7000-8000-000000000703') = 2);
UPDATE approval_requests SET state = 'approved', resolved_at = now()
 WHERE id = '01900000-0000-7000-8000-000000000703';
SELECT pg_temp.must('REV-04 a link made by the requester is self-approval',
                    pg_temp.votes('01900000-0000-7000-8000-000000000704') = 0);
SELECT pg_temp.must('REV-04 a link made by the requesting key''s sponsor is self-approval',
                    pg_temp.votes('01900000-0000-7000-8000-000000000705') = 0);
SELECT pg_temp.must('REV-05 a revoked link''s approval stops counting',
                    pg_temp.votes('01900000-0000-7000-8000-000000000706') = 0);
SELECT pg_temp.must('REV-05 a creator without can_approve gives no vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000707') = 0);
SELECT pg_temp.must('REV-05 an invitee who is a member gives no vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000708') = 0);
SELECT pg_temp.must('REV-05 a snapshot without reviewer approvals gives no vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000709') = 0);
SELECT pg_temp.must('REV-05 a restricted creator who can''t reach a destination gives no vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000710') = 0);
SELECT pg_temp.must('REV-05 a restricted creator who reaches every destination gives a vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000711') = 1);
SELECT pg_temp.must('a reviewer approval through a qualifying link counts',
                    pg_temp.votes('01900000-0000-7000-8000-000000000712') = 1);
SELECT pg_temp.must('REV-05 one source whose policy turns reviewer approvals off gives no vote',
                    pg_temp.votes('01900000-0000-7000-8000-000000000713') = 0);
SELECT pg_temp.must('REV-04 a link by the requester counts where self-approval is allowed',
                    pg_temp.votes('01900000-0000-7000-8000-000000000714') = 1);

SELECT pg_temp.refused('a reviewer decision under another address than the link''s invitee',
  '01900000-0000-7000-8000-0000000005c2', '01900000-0000-7000-8000-000000000712', 'someone@x');
SELECT pg_temp.refused('a reviewer decision through a comment-only link',
  '01900000-0000-7000-8000-0000000005ca', '01900000-0000-7000-8000-000000000712', 'r3@x');
SELECT pg_temp.refused('a reviewer decision on a post outside the link''s set',
  '01900000-0000-7000-8000-0000000005c2', '01900000-0000-7000-8000-000000000711', 'r1@x');

SELECT set_config('app.actor', 'reviewer:01900000-0000-7000-8000-0000000005c9', true);
DO $$
BEGIN
  INSERT INTO approval_decisions (workspace_id, request_id, decision, approver_kind, review_link_id, reviewer_email,
                                  reviewer_email_normalized, otp_verified_at)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-000000000702', 'approve', 'reviewer',
          '01900000-0000-7000-8000-0000000005c9', ' R1@X', 'r1@x', now());
  RAISE EXCEPTION 'FAIL REV-08 one normalized email voted twice across links';
EXCEPTION WHEN unique_violation THEN NULL;
END $$;

RESET ROLE;
UPDATE approval_policies SET allow_reviewer_links = false
 WHERE workspace_id = '01900000-0000-7000-8000-000000000501';
SET ROLE kronaut_app;
SELECT pg_temp.must('REV-05 a live policy without reviewer approvals stops a given approval counting',
                    pg_temp.votes('01900000-0000-7000-8000-000000000712') = 0);
RESET ROLE;
UPDATE approval_policies SET allow_reviewer_links = true
 WHERE workspace_id = '01900000-0000-7000-8000-000000000501';
SET ROLE kronaut_app;
SELECT pg_temp.must('the policy allowing reviewer approvals again counts the approval again',
                    pg_temp.votes('01900000-0000-7000-8000-000000000712') = 1);

UPDATE review_links SET can_decide = false WHERE id = '01900000-0000-7000-8000-0000000005c2';
SELECT pg_temp.must('REV-05 a link turned comment-only stops its given approval counting',
                    pg_temp.votes('01900000-0000-7000-8000-000000000712') = 0);
SELECT pg_temp.frozen('a comment-only link never becomes a deciding one',
  $q$UPDATE review_links SET can_decide = true WHERE id = '01900000-0000-7000-8000-0000000005c2'$q$);
SELECT pg_temp.frozen('REV-08 a link''s creator never changes',
  $q$UPDATE review_links SET created_by = '01900000-0000-7000-8000-0000000005a2'
      WHERE id = '01900000-0000-7000-8000-0000000005c9'$q$);
SELECT pg_temp.frozen('a link''s invitee never changes',
  $q$UPDATE review_links SET invitee_email = 'other@x', invitee_email_normalized = 'other@x'
      WHERE id = '01900000-0000-7000-8000-0000000005c3'$q$);
SELECT pg_temp.frozen('REV-05 a revoked link is never revived',
  $q$UPDATE review_links SET revoked_at = NULL WHERE id = '01900000-0000-7000-8000-0000000005c8'$q$);
UPDATE review_links SET revoked_at = now(), revoked_by = app_actor_id('user'), otp_failures = 1
 WHERE id = '01900000-0000-7000-8000-0000000005c3';

RESET ROLE;
ROLLBACK;
