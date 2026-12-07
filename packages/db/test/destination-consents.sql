-- Destination consent guard (ADR-0087): only the acting person writes consent, an approve row needs their approve
-- decision on the open request and the request's hash, a schedule row the frozen hash, and rows never change.

BEGIN;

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

CREATE FUNCTION pg_temp.consent(via text, request uuid, u uuid, hash text, v smallint) RETURNS void
LANGUAGE sql AS $$
  INSERT INTO destination_consents (workspace_id, destination_id, content_hash, content_hash_v, settings, via,
                                    request_id, user_id)
  VALUES ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-0000000003d1',
          decode(repeat(hash, 32), 'hex'), v, '{"privacyLevel": "SELF_ONLY"}', via, request, u)
$$;

SET session_replication_role = replica;
INSERT INTO organizations (id, name) VALUES ('01900000-0000-7000-8000-000000000010', 'Consent Org');
INSERT INTO workspaces (id, organization_id, name, slug, timezone)
VALUES ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-000000000010',
        'Consent', 'consent', 'Europe/Bratislava');
INSERT INTO users (id, email, email_normalized, display_name, password_hash) VALUES
  ('01900000-0000-7000-8000-0000000000b1', 'approver@x', 'approver@x', 'Approver', 'h'),
  ('01900000-0000-7000-8000-0000000000b2', 'other@x', 'other@x', 'Other', 'h');
INSERT INTO memberships (workspace_id, user_id, role, can_approve) VALUES
  ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-0000000000b1', 'owner', true),
  ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-0000000000b2', 'editor', true);
INSERT INTO access_grants (workspace_id, id, kind, name, sponsor_user_id, scopes)
VALUES ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-0000000000a1', 'api_key', 'Agent',
        '01900000-0000-7000-8000-0000000000b1', ARRAY['posts:schedule']);
INSERT INTO posts (workspace_id, id, origin)
VALUES ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-000000000101', 'ui');
INSERT INTO social_accounts (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind,
                             display_name)
VALUES ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-0000000000d1', 'tiktok',
        '01900000-0000-7000-8000-0000000000f1', 'creator', 'profile', 'Creator');
INSERT INTO post_destinations (workspace_id, id, post_id, variant_id, social_account_id, provider, publish_type,
                               selection_source, account_label, frozen_at, frozen_post_version, content_hash,
                               content_hash_v)
VALUES ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-0000000003d1',
        '01900000-0000-7000-8000-000000000101', '01900000-0000-7000-8000-000000000101',
        '01900000-0000-7000-8000-0000000000d1', 'tiktok', 'video', 'manual', 'Creator', now(), 1,
        decode(repeat('ab', 32), 'hex'), 1);
INSERT INTO approval_requests (workspace_id, id, post_id, post_version, content_hash, content_hash_v,
                               policy_snapshot, required_approvals, requested_by_user_id, state, resolved_at)
VALUES
  ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-000000000201',
   '01900000-0000-7000-8000-000000000101', 1, decode(repeat('ab', 32), 'hex'), 1, '{}', 1,
   '01900000-0000-7000-8000-0000000000b2', 'open', NULL),
  ('01900000-0000-7000-8000-000000000001', '01900000-0000-7000-8000-000000000202',
   '01900000-0000-7000-8000-000000000101', 1, decode(repeat('ab', 32), 'hex'), 1, '{}', 1,
   '01900000-0000-7000-8000-0000000000b2', 'approved', now());
INSERT INTO approval_request_destinations (workspace_id, request_id, destination_id, content_hash, schedule_bound)
SELECT '01900000-0000-7000-8000-000000000001', r, '01900000-0000-7000-8000-0000000003d1',
       decode(repeat('ab', 32), 'hex'), false
  FROM unnest(ARRAY['01900000-0000-7000-8000-000000000201', '01900000-0000-7000-8000-000000000202']::uuid[]) r;
INSERT INTO approval_decisions (workspace_id, request_id, decision, approver_kind, user_id, session_reauth_at)
SELECT '01900000-0000-7000-8000-000000000001', r, 'approve', 'user', '01900000-0000-7000-8000-0000000000b1', now()
  FROM unnest(ARRAY['01900000-0000-7000-8000-000000000201', '01900000-0000-7000-8000-000000000202']::uuid[]) r;
SET session_replication_role = origin;

SET ROLE kronaut_app;
SELECT set_config('app.workspace_id', '01900000-0000-7000-8000-000000000001', true);

SELECT set_config('app.actor', 'grant:01900000-0000-7000-8000-0000000000a1', true);
SELECT pg_temp.must_fail('a key cannot write consent',
  $$SELECT pg_temp.consent('schedule', NULL, '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint)$$, 'KR006');
SELECT set_config('app.actor', 'system', true);
SELECT pg_temp.must_fail('a job cannot write consent',
  $$SELECT pg_temp.consent('schedule', NULL, '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint)$$, 'KR006');

SELECT set_config('app.actor', 'user:01900000-0000-7000-8000-0000000000b1', true);
SELECT pg_temp.must_fail('a person cannot write consent in another person''s name',
  $$SELECT pg_temp.consent('schedule', NULL, '01900000-0000-7000-8000-0000000000b2', 'ab', 1::smallint)$$, 'KR006');
SELECT pg_temp.must_fail('an approve row names its request',
  $$SELECT pg_temp.consent('approve', NULL, '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint)$$, 'KR004');
SELECT pg_temp.must_fail('a schedule row names no request',
  $$SELECT pg_temp.consent('schedule', '01900000-0000-7000-8000-000000000201',
                           '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint)$$, '23514');
SELECT pg_temp.must_fail('an approve row needs the request''s hash',
  $$SELECT pg_temp.consent('approve', '01900000-0000-7000-8000-000000000201',
                           '01900000-0000-7000-8000-0000000000b1', 'cd', 1::smallint)$$, 'KR004');
SELECT pg_temp.must_fail('an approve row needs an open request',
  $$SELECT pg_temp.consent('approve', '01900000-0000-7000-8000-000000000202',
                           '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint)$$, 'KR004');
SELECT pg_temp.consent('approve', '01900000-0000-7000-8000-000000000201', '01900000-0000-7000-8000-0000000000b1',
                       'ab', 1::smallint);
SELECT pg_temp.must_fail('one approve row per approver and request',
  $$SELECT pg_temp.consent('approve', '01900000-0000-7000-8000-000000000201',
                           '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint)$$, '23505');
SELECT pg_temp.must_fail('a schedule row needs the frozen hash',
  $$SELECT pg_temp.consent('schedule', NULL, '01900000-0000-7000-8000-0000000000b1', 'cd', 1::smallint)$$, 'KR004');
SELECT pg_temp.must_fail('a schedule row needs the frozen hash version',
  $$SELECT pg_temp.consent('schedule', NULL, '01900000-0000-7000-8000-0000000000b1', 'ab', 2::smallint)$$, 'KR004');
SELECT pg_temp.consent('schedule', NULL, '01900000-0000-7000-8000-0000000000b1', 'ab', 1::smallint);

SELECT set_config('app.actor', 'user:01900000-0000-7000-8000-0000000000b2', true);
SELECT pg_temp.must_fail('an approve row needs the approver''s approve decision',
  $$SELECT pg_temp.consent('approve', '01900000-0000-7000-8000-000000000201',
                           '01900000-0000-7000-8000-0000000000b2', 'ab', 1::smallint)$$, 'KR004');
SELECT pg_temp.must_fail('the app role cannot update consent',
  $$UPDATE destination_consents SET settings = '{}'$$, '42501');
SELECT pg_temp.must_fail('the app role cannot delete consent',
  $$DELETE FROM destination_consents$$, '42501');

RESET ROLE;
SELECT pg_temp.must_fail('consent rows are immutable',
  $$UPDATE destination_consents SET settings = '{}'$$, 'KR005');

DO $$
BEGIN
  IF (SELECT count(*) FROM destination_consents) <> 2 THEN
    RAISE EXCEPTION 'expected 2 consent rows, got %', (SELECT count(*) FROM destination_consents);
  END IF;
END $$;

ROLLBACK;
