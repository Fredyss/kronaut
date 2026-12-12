-- Making a review link (ADR-0016, ADR-0090): only the acting member makes or revokes a link, and its post set is
-- filled by its creator in the transaction that made it and never grows or changes afterwards.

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

CREATE FUNCTION pg_temp.must(label text, ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAIL %', label; END IF;
END $$;

CREATE FUNCTION pg_temp.act(actor text) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('app.actor', actor, true)
$$;

SET session_replication_role = replica;
INSERT INTO organizations (id, name) VALUES ('01900000-0000-7000-8000-000000000910', 'Making Org');
INSERT INTO workspaces (id, organization_id, name, slug, timezone)
VALUES ('01900000-0000-7000-8000-000000000901', '01900000-0000-7000-8000-000000000910',
        'Making', 'making', 'Europe/Bratislava');
INSERT INTO users (id, email, email_normalized, display_name, password_hash) VALUES
  ('01900000-0000-7000-8000-0000000009a1', 'maker@x', 'maker@x', 'Maker', 'h'),
  ('01900000-0000-7000-8000-0000000009a2', 'other@x', 'other@x', 'Other', 'h');
INSERT INTO memberships (workspace_id, user_id, role, can_approve)
SELECT '01900000-0000-7000-8000-000000000901', u, 'editor', true
  FROM (VALUES ('01900000-0000-7000-8000-0000000009a1'::uuid), ('01900000-0000-7000-8000-0000000009a2')) t(u);
INSERT INTO access_grants (workspace_id, id, kind, name, sponsor_user_id, scopes)
VALUES ('01900000-0000-7000-8000-000000000901', '01900000-0000-7000-8000-0000000009b1', 'api_key', 'Agent',
        '01900000-0000-7000-8000-0000000009a1', ARRAY['posts:read']);
INSERT INTO posts (workspace_id, id, origin) VALUES
  ('01900000-0000-7000-8000-000000000901', '01900000-0000-7000-8000-0000000009d1', 'ui'),
  ('01900000-0000-7000-8000-000000000901', '01900000-0000-7000-8000-0000000009d2', 'ui');
-- A link made yesterday, by an earlier transaction.
INSERT INTO review_links (workspace_id, id, token_hash, invitee_email, invitee_email_normalized, expires_at,
                          created_by, created_at)
VALUES ('01900000-0000-7000-8000-000000000901', '01900000-0000-7000-8000-0000000009c0',
        decode(repeat('c0', 32), 'hex'), 'old@x', 'old@x', now() + interval '7 days',
        '01900000-0000-7000-8000-0000000009a1', now() - interval '1 day');
SET session_replication_role = origin;

SET ROLE kronaut_app;
SELECT set_config('app.workspace_id', '01900000-0000-7000-8000-000000000901', true);
SELECT pg_temp.act('user:01900000-0000-7000-8000-0000000009a1');

SELECT pg_temp.must_fail('REV-08 a link made under another member''s name, so one member can''t split votes', $q$
  INSERT INTO review_links (workspace_id, id, token_hash, expires_at, created_by)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', decode(repeat('c1', 32), 'hex'),
          now() + interval '7 days', '01900000-0000-7000-8000-0000000009a2')$q$, 'KR006');
SELECT pg_temp.must_fail('a link made already revoked', $q$
  INSERT INTO review_links (workspace_id, id, token_hash, expires_at, created_by, revoked_at, revoked_by)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', decode(repeat('c1', 32), 'hex'),
          now() + interval '7 days', '01900000-0000-7000-8000-0000000009a1', now(),
          '01900000-0000-7000-8000-0000000009a1')$q$, 'KR005');

SELECT pg_temp.act('grant:01900000-0000-7000-8000-0000000009b1');
SELECT pg_temp.must_fail('an API key makes a link', $q$
  INSERT INTO review_links (workspace_id, id, token_hash, expires_at, created_by)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', decode(repeat('c1', 32), 'hex'),
          now() + interval '7 days', '01900000-0000-7000-8000-0000000009a1')$q$, 'KR006');
SELECT pg_temp.act('reviewer:01900000-0000-7000-8000-0000000009c0');
SELECT pg_temp.must_fail('a reviewer makes a link', $q$
  INSERT INTO review_links (workspace_id, id, token_hash, expires_at, created_by)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', decode(repeat('c1', 32), 'hex'),
          now() + interval '7 days', '01900000-0000-7000-8000-0000000009a1')$q$, 'KR006');

SELECT pg_temp.act('user:01900000-0000-7000-8000-0000000009a1');
INSERT INTO review_links (workspace_id, id, token_hash, expires_at, created_by, created_at)
VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', decode(repeat('c1', 32), 'hex'),
        now() + interval '7 days', '01900000-0000-7000-8000-0000000009a1', now() - interval '1 day');
SELECT pg_temp.must('a link is made at the start of its transaction, whatever the caller says',
  (SELECT created_at = now() FROM review_links WHERE id = '01900000-0000-7000-8000-0000000009c1'));
INSERT INTO review_link_posts (workspace_id, review_link_id, post_id)
VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', '01900000-0000-7000-8000-0000000009d1');

SELECT pg_temp.must_fail('REV-08 a link made earlier never gains a post', $q$
  INSERT INTO review_link_posts (workspace_id, review_link_id, post_id)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c0', '01900000-0000-7000-8000-0000000009d1')$q$,
  'KR005');
SELECT pg_temp.must_fail('a link''s post is never swapped', $q$
  UPDATE review_link_posts SET post_id = '01900000-0000-7000-8000-0000000009d2'
   WHERE review_link_id = '01900000-0000-7000-8000-0000000009c1'$q$, 'KR005');
SELECT pg_temp.act('user:01900000-0000-7000-8000-0000000009a2');
SELECT pg_temp.must_fail('another member never adds a post to a link', $q$
  INSERT INTO review_link_posts (workspace_id, review_link_id, post_id)
  VALUES (app_workspace_id(), '01900000-0000-7000-8000-0000000009c1', '01900000-0000-7000-8000-0000000009d2')$q$,
  'KR005');

SELECT pg_temp.must_fail('a revoke under another member''s name', $q$
  UPDATE review_links SET revoked_at = now(), revoked_by = '01900000-0000-7000-8000-0000000009a1'
   WHERE id = '01900000-0000-7000-8000-0000000009c0'$q$, 'KR006');
SELECT pg_temp.must_fail('a revoke without a revoker', $q$
  UPDATE review_links SET revoked_at = now() WHERE id = '01900000-0000-7000-8000-0000000009c0'$q$, 'KR006');
SELECT pg_temp.must_fail('an unrevoked link has no revoker', $q$
  UPDATE review_links SET revoked_by = '01900000-0000-7000-8000-0000000009a2'
   WHERE id = '01900000-0000-7000-8000-0000000009c0'$q$, 'KR005');
UPDATE review_links SET revoked_at = now(), revoked_by = '01900000-0000-7000-8000-0000000009a2'
 WHERE id = '01900000-0000-7000-8000-0000000009c0';

SELECT pg_temp.act('user:01900000-0000-7000-8000-0000000009a1');
DELETE FROM review_link_posts WHERE review_link_id = '01900000-0000-7000-8000-0000000009c1';
SELECT pg_temp.must('a post still leaves a link''s set',
  NOT EXISTS (SELECT 1 FROM review_link_posts WHERE review_link_id = '01900000-0000-7000-8000-0000000009c1'));

RESET ROLE;
ROLLBACK;
