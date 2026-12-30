-- Erasing a reviewer (ADR-0107): a decision and a link's invitee change only through erase_reviewer, and only to a
-- placeholder. Runs as a superuser in one transaction that is rolled back; any failure raises.
\set ON_ERROR_STOP 1
\o /dev/null
BEGIN;

CREATE FUNCTION pg_temp.must(label text, ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL %', label; END IF;
END $$;

CREATE FUNCTION pg_temp.must_fail(label text, stmt text, code text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE stmt;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE = code THEN RETURN; END IF;
    RAISE EXCEPTION 'FAIL %: expected %, got % %', label, code, SQLSTATE, SQLERRM;
  END;
  RAISE EXCEPTION 'FAIL %: expected %, no error', label, code;
END $$;

\set WS '''01900000-0000-7000-8000-000000000b01'''
\set U '''01900000-0000-7000-8000-000000000ba1'''
\set L1 '''01900000-0000-7000-8000-000000000bc1'''
\set L2 '''01900000-0000-7000-8000-000000000bc2'''
\set L3 '''01900000-0000-7000-8000-000000000bc3'''

SET session_replication_role = replica;
INSERT INTO organizations (id, name) VALUES ('01900000-0000-7000-8000-000000000b10', 'Org');
INSERT INTO workspaces (id, organization_id, name, slug, timezone)
VALUES (:WS, '01900000-0000-7000-8000-000000000b10', 'W', 'erasure', 'Europe/Bratislava');
INSERT INTO users (id, email, email_normalized, display_name, password_hash) VALUES (:U, 'o@x', 'o@x', 'O', 'h');
INSERT INTO memberships (workspace_id, user_id, role) VALUES (:WS, :U, 'owner');
INSERT INTO review_links (workspace_id, id, token_hash, invitee_email, invitee_email_normalized, invitee_name,
                          can_decide, expires_at, created_by, created_at) VALUES
  (:WS, :L1, sha256('1'), 'Ana@x', 'ana@x', 'Ana', true, now() + interval '1 day', :U, now()),
  (:WS, :L2, sha256('2'), 'ana@x', 'ana@x', 'Ana', true, now() + interval '1 day', :U, now() - interval '1 day'),
  (:WS, :L3, sha256('3'), 'eve@x', 'eve@x', 'Eve', true, now() + interval '1 day', :U, now());
INSERT INTO approval_requests (workspace_id, id, post_id, post_version, content_hash, content_hash_v, policy_snapshot,
                               required_approvals, requested_by_user_id)
SELECT :WS, r::uuid, gen_random_uuid(), 1, sha256('c'), 1, '{}', 1, :U
  FROM unnest(ARRAY['01900000-0000-7000-8000-000000000be1', '01900000-0000-7000-8000-000000000be3']) r;
INSERT INTO approval_decisions (workspace_id, id, request_id, decision, approver_kind, review_link_id, reviewer_email,
                                reviewer_email_normalized, otp_verified_at) VALUES
  (:WS, '01900000-0000-7000-8000-000000000bd1', '01900000-0000-7000-8000-000000000be1', 'approve', 'reviewer', :L1, 'Ana@x', 'ana@x', now()),
  (:WS, '01900000-0000-7000-8000-000000000bd3', '01900000-0000-7000-8000-000000000be3', 'approve', 'reviewer', :L3, 'eve@x', 'eve@x', now());
INSERT INTO idempotency_keys (workspace_id, actor_key, key, request_hash, state, expires_at) VALUES
  (:WS, 'reviewer:' || :L1, 'key-of-ana', sha256('1'), 'completed', now() + interval '1 day'),
  (:WS, 'reviewer:' || :L3, 'key-of-eve', sha256('1'), 'completed', now() + interval '1 day');
SET session_replication_role = origin;

SET ROLE kronaut_app;
SELECT set_config('app.workspace_id', :WS, false), set_config('app.actor', 'grant:' || :U, false);
SELECT pg_temp.must_fail('a key erases nobody', $$SELECT erase_reviewer('ana@x')$$, 'KR006');
SELECT set_config('app.actor', 'user:' || :U, false);
SELECT pg_temp.must_fail('every link is revoked first', $$SELECT erase_reviewer('ana@x')$$, 'KR001');
UPDATE review_links SET revoked_at = now(), revoked_by = :U WHERE id = :L1;
SELECT pg_temp.must_fail('every link, not one of them', $$SELECT erase_reviewer('ana@x')$$, 'KR001');
UPDATE review_links SET revoked_at = now(), revoked_by = :U WHERE id IN (:L2, :L3);

SELECT pg_temp.must_fail('the app cannot erase a link itself',
  $$UPDATE review_links SET invitee_email = 'erased-1@erased.invalid', invitee_name = NULL,
           invitee_email_normalized = 'erased-1@erased.invalid'$$, 'KR005');
SELECT pg_temp.must_fail('the app cannot change a decision',
  $$UPDATE approval_decisions SET reviewer_email = 'x'$$, '42501');
SELECT pg_temp.must_fail('no link is made for a placeholder',
  $$INSERT INTO review_links (workspace_id, token_hash, invitee_email, invitee_email_normalized, expires_at, created_by)
    SELECT app_workspace_id(), sha256('4'), 'erased-1@erased.invalid', 'erased-1@erased.invalid',
           now() + interval '1 day', app_actor_id('user')$$, 'KR005');

SELECT pg_temp.must('nobody by that address', erase_reviewer('nobody@x') = '{}');
SELECT pg_temp.must('oldest link first', erase_reviewer('ana@x') = ARRAY[:L2, :L1]::uuid[]);
SELECT pg_temp.must('one placeholder for all of them', NOT EXISTS (
  SELECT 1 FROM review_links WHERE id IN (:L1, :L2) AND (invitee_name IS NOT NULL
     OR invitee_email <> 'erased-' || :L2 || '@erased.invalid' OR invitee_email_normalized <> invitee_email)));
SELECT pg_temp.must('the decision stays, without the address', EXISTS (
  SELECT 1 FROM approval_decisions WHERE review_link_id = :L1 AND decision = 'approve'
     AND reviewer_email = 'erased-' || :L2 || '@erased.invalid'));
SELECT pg_temp.must('stored answers go, only theirs',
  (SELECT array_agg(key) FROM idempotency_keys) = ARRAY['key-of-eve']);
SELECT pg_temp.must('another reviewer stays',
  (SELECT reviewer_email FROM approval_decisions WHERE review_link_id = :L3) = 'eve@x'
  AND (SELECT invitee_name FROM review_links WHERE id = :L3) = 'Eve');
SELECT pg_temp.must('a second time finds nothing', erase_reviewer('ana@x') = '{}'
  AND erase_reviewer('erased-' || :L2 || '@erased.invalid') = '{}');
RESET ROLE;

-- The exception is for the table's owner, here the superuser that migrated, and it covers nothing else.
SELECT pg_temp.must_fail('not to another address',
  $$UPDATE approval_decisions SET reviewer_email = 'z@x', reviewer_email_normalized = 'z@x'
     WHERE reviewer_email = 'eve@x'$$, 'KR005');
SELECT pg_temp.must_fail('not together with the decision',
  $$UPDATE approval_decisions SET reviewer_email = 'e@erased.invalid', reviewer_email_normalized = 'e@erased.invalid',
           decision = 'reject' WHERE reviewer_email = 'eve@x'$$, 'KR005');
SELECT pg_temp.must_fail('not from a placeholder',
  $$UPDATE approval_decisions SET reviewer_email = 'e@erased.invalid', reviewer_email_normalized = 'e@erased.invalid'
     WHERE reviewer_email LIKE 'erased-%'$$, 'KR005');
SELECT pg_temp.must_fail('a link not to another address',
  $$UPDATE review_links SET invitee_email = 'z@x', invitee_email_normalized = 'z@x' WHERE invitee_email = 'eve@x'$$,
  'KR005');
SELECT pg_temp.must_fail('a link not together with its rights',
  $$UPDATE review_links SET invitee_email = 'e@erased.invalid', invitee_email_normalized = 'e@erased.invalid',
           invitee_name = NULL, can_comment = NOT can_comment WHERE invitee_email = 'eve@x'$$, 'KR005');
ROLLBACK;
