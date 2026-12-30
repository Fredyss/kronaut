-- Deleting a workspace (ADR-0107): the database keeps the 7 days, whatever the app asks. Runs as a superuser in one
-- transaction that is rolled back; any failure raises.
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

-- Only a superuser can date a request back here: the trigger is off for this one statement.
CREATE FUNCTION pg_temp.request_was(ws uuid, ago interval) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  SET LOCAL session_replication_role = replica;
  UPDATE public.workspaces SET deletion_requested_at = clock_timestamp() - ago WHERE id = ws;
  SET LOCAL session_replication_role = origin;
END $$;

\set ORG '''00000000-0000-7000-8000-0000000000a1'''
\set WA '''00000000-0000-7000-8000-0000000000b1'''
\set WB '''00000000-0000-7000-8000-0000000000b2'''
\set UA '''00000000-0000-7000-8000-0000000000c1'''
\set UB '''00000000-0000-7000-8000-0000000000c2'''
\set SA '''00000000-0000-7000-8000-0000000000d1'''

INSERT INTO instance_state (instance_id) VALUES (gen_random_uuid()) ON CONFLICT DO NOTHING;
INSERT INTO organizations (id, name) VALUES (:ORG, 'Org');
INSERT INTO workspaces (id, organization_id, name, slug, timezone) VALUES
  (:WA, :ORG, 'A', 'wa', 'Europe/Bratislava'), (:WB, :ORG, 'B', 'wb', 'Europe/Prague');
INSERT INTO users (id, email, email_normalized, display_name, password_hash) VALUES
  (:UA, 'a@x', 'a@x', 'A', 'h'), (:UB, 'b@x', 'b@x', 'B', 'h');
INSERT INTO memberships (workspace_id, user_id, role) VALUES
  (:WA, :UA, 'owner'), (:WB, :UA, 'owner'), (:WA, :UB, 'admin');
INSERT INTO provider_apps (id, provider, client_id) VALUES ('00000000-0000-7000-8000-0000000001c1', 'x_com', 'c');
INSERT INTO social_accounts (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind, display_name)
VALUES (:WA, :SA, 'x_com', '00000000-0000-7000-8000-0000000001c1', '1', 'profile', 'H');
INSERT INTO audit_events (workspace_id, actor_kind, actor_id, surface, action, outcome, correlation_id)
SELECT ws, 'user', :UA, 'ui', 'post.created', 'ok', gen_random_uuid()
  FROM unnest(ARRAY[:WA, :WA, :WA, :WB]::uuid[]) ws;

SET ROLE kronaut_app;
SELECT set_config('app.actor', 'user:' || :UA, false), set_config('app.workspace_id', :WA, false);

SELECT pg_temp.must_fail('the app role cannot delete a workspace',
  $$DELETE FROM workspaces$$, '42501');
SELECT pg_temp.must_fail('a request cannot be dated back',
  $$UPDATE workspaces SET deletion_requested_at = now() - interval '8 days'$$, 'KR005');
SELECT pg_temp.must_fail('the counter belongs to the function',
  $$UPDATE workspaces SET deletion_audit_rows = 5$$, '42501');
SELECT pg_temp.must_fail('an open workspace is not deleted',
  $$SELECT delete_workspace('00000000-0000-7000-8000-0000000000b1')$$, 'KR001');
SELECT pg_temp.must_fail('nor its audit rows',
  $$SELECT purge_workspace_audit('00000000-0000-7000-8000-0000000000b1', 10)$$, 'KR001');

UPDATE workspaces SET deletion_requested_at = now() WHERE id = :WA;
SELECT pg_temp.must('the owner sees the closed workspace',
  (SELECT array_agg(workspace_id) FROM auth_user_closed_workspaces(:UA)) = ARRAY[:WA]::uuid[]);
SELECT pg_temp.must('the owner no longer has it as a workspace',
  NOT EXISTS (SELECT 1 FROM auth_user_workspaces(:UA) w WHERE w.workspace_id = :WA));
SELECT pg_temp.must_fail('nobody lists the closed workspaces of another person',
  $$SELECT * FROM auth_user_closed_workspaces('00000000-0000-7000-8000-0000000000c2')$$, 'KR006');
SELECT set_config('app.actor', 'user:' || :UB, false);
SELECT pg_temp.must('an admin does not see it', NOT EXISTS (SELECT 1 FROM auth_user_closed_workspaces(:UB)));
SELECT set_config('app.actor', 'user:' || :UA, false);
SELECT pg_temp.must('no sweep before the 7 days', NOT EXISTS (SELECT 1 FROM sweep_deletable_workspaces(10)));
SELECT pg_temp.must_fail('no delete before the 7 days',
  $$SELECT delete_workspace('00000000-0000-7000-8000-0000000000b1')$$, 'KR001');

SELECT pg_temp.request_was(:WA, interval '6 days 23 hours 59 minutes');
SELECT pg_temp.must_fail('the app cannot start the 7 days again',
  $$UPDATE workspaces SET deletion_requested_at = now()$$, 'KR001');
UPDATE workspaces SET deletion_requested_at = NULL WHERE id = :WA;
SELECT pg_temp.must('undone on the last day',
  (SELECT deletion_requested_at IS NULL FROM workspaces WHERE id = :WA));
UPDATE workspaces SET deletion_requested_at = now() WHERE id = :WA;

RESET ROLE;
UPDATE memberships SET role = 'admin' WHERE workspace_id = :WA AND user_id = :UA;
SET ROLE kronaut_app;
SELECT pg_temp.must_fail('no undo without an owner',
  $$UPDATE workspaces SET deletion_requested_at = NULL$$, 'KR001');
RESET ROLE;
SELECT pg_temp.must_fail('not for the table owner either',
  $$UPDATE workspaces SET deletion_requested_at = NULL WHERE id = '00000000-0000-7000-8000-0000000000b1'$$, 'KR001');
UPDATE memberships SET role = 'owner' WHERE workspace_id = :WA AND user_id = :UA;

-- now() stands still in this transaction, as it does for one that waited for the row lock past the 7 days.
SET session_replication_role = replica;
UPDATE workspaces SET deletion_requested_at = now() - interval '168 hours' + interval '1 microsecond' WHERE id = :WA;
SET session_replication_role = origin;
SELECT pg_temp.must('the transaction began within the 7 days',
  (SELECT now() < deletion_requested_at + interval '168 hours' FROM workspaces WHERE id = :WA));
SET ROLE kronaut_app;
SELECT pg_temp.must_fail('no undo when the 7 days ended while it waited',
  $$UPDATE workspaces SET deletion_requested_at = NULL$$, 'KR001');
SELECT pg_temp.must('and the final delete may go on',
  purge_workspace_audit('00000000-0000-7000-8000-0000000000b1', 0) = 0);
RESET ROLE;

SELECT pg_temp.request_was(:WA, interval '7 days 1 minute');
SET ROLE kronaut_operator;
SELECT pg_temp.must('the operator lists what is closed',
  (SELECT array_agg(workspace_id) FROM list_pending_deletions()) = ARRAY[:WA]::uuid[]);
SELECT pg_temp.must_fail('the operator cannot delete',
  $$SELECT delete_workspace('00000000-0000-7000-8000-0000000000b1')$$, '42501');
SELECT instance_pause();
SET ROLE kronaut_app;
SELECT pg_temp.must_fail('no undo after the 7 days',
  $$UPDATE workspaces SET deletion_requested_at = NULL$$, 'KR001');
SELECT pg_temp.must('AR-03 no sweep while paused', NOT EXISTS (SELECT 1 FROM sweep_deletable_workspaces(10)));
SELECT pg_temp.must_fail('AR-03 no delete while paused',
  $$SELECT delete_workspace('00000000-0000-7000-8000-0000000000b1')$$, 'KR001');
SELECT pg_temp.must_fail('AR-03 no audit purge while paused',
  $$SELECT purge_workspace_audit('00000000-0000-7000-8000-0000000000b1', 10)$$, 'KR001');
RESET ROLE;

-- A restore starts the 7 days again and pauses.
SET ROLE kronaut_operator;
SELECT instance_mark_restored();
RESET ROLE;
SELECT pg_temp.must('a restore starts the 7 days again',
  (SELECT deletion_requested_at = now() FROM workspaces WHERE id = :WA));
SELECT pg_temp.must('and leaves an open workspace alone',
  (SELECT deletion_requested_at IS NULL FROM workspaces WHERE id = :WB));
UPDATE instance_state SET publishing_paused = false, paused_reason = NULL;
SELECT pg_temp.request_was(:WA, interval '7 days 1 minute');

SET ROLE kronaut_app;
SELECT pg_temp.must('swept after the 7 days',
  (SELECT array_agg(workspace_id) FROM sweep_deletable_workspaces(10)) = ARRAY[:WA]::uuid[]);
SELECT pg_temp.must_fail('not while a channel is connected',
  $$SELECT delete_workspace('00000000-0000-7000-8000-0000000000b1')$$, 'KR001');
RESET ROLE;
UPDATE social_accounts SET status = 'disconnected' WHERE id = :SA;
SET ROLE kronaut_app;
SELECT pg_temp.must('audit rows go in batches', purge_workspace_audit(:WA, 2) = 2);
SELECT pg_temp.must('and are counted', (SELECT deletion_audit_rows = 2 FROM workspaces WHERE id = :WA));
SELECT delete_workspace(:WA);
RESET ROLE;
SELECT pg_temp.must('the workspace is gone', (SELECT array_agg(id) FROM workspaces) = ARRAY[:WB]::uuid[]);
SELECT pg_temp.must('with its audit rows, and only those',
  (SELECT array_agg(workspace_id) FROM audit_events) = ARRAY[:WB]::uuid[]);
SELECT pg_temp.must('the receipt counts',
  (SELECT counts = '{"posts": 0, "media": 0, "channels": 1, "members": 2, "audit_rows": 3}'::jsonb
     FROM deletion_receipts WHERE subject_kind = 'workspace' AND subject_id = :WA));
SELECT pg_temp.must('the organization stays while it has a workspace',
  EXISTS (SELECT 1 FROM organizations WHERE id = :ORG));

SELECT pg_temp.request_was(:WB, interval '7 days 1 minute');
SET ROLE kronaut_app;
SELECT delete_workspace(:WB);
SELECT instance_set_deletion_log(:UA);
SELECT instance_set_deletion_log(:UB);
RESET ROLE;
SELECT pg_temp.must('the last workspace takes its organization',
  NOT EXISTS (SELECT 1 FROM organizations WHERE id = :ORG)
  AND (SELECT count(*) FROM deletion_receipts WHERE subject_kind = 'organization' AND subject_id = :ORG) = 1);
SELECT pg_temp.must('only the first log id is kept', (SELECT deletion_log_id = :UA FROM instance_state));
ROLLBACK;
