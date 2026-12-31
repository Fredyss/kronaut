SET LOCAL lock_timeout = '5s';

-- The app is stopped for this upgrade. A worker that still runs waits here and then lacks the right to send.
-- In a DO block, because the CI schema job runs migrations outside a transaction, where a plain LOCK TABLE fails.
DO $$ BEGIN
  LOCK TABLE post_destinations, destination_items, publish_attempts IN SHARE ROW EXCLUSIVE MODE;
END $$;

-- What the broker knows about each part it sent (PRD-010). No foreign key to the destination: a post that is deleted
-- and made again under the same id doesn't make its record forget.
CREATE TABLE destination_sends (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  destination_id uuid NOT NULL,
  position smallint NOT NULL CHECK (position BETWEEN 0 AND 99),
  role text NOT NULL CHECK (role IN ('main','thread','comment')),
  social_account_id uuid NOT NULL,
  provider text NOT NULL,
  publish_type text NOT NULL,
  settings jsonb,
  media jsonb CHECK (jsonb_typeof(media) = 'array'),
  content_hash hash32,
  frozen_at timestamptz,
  rendered_text text, rendered_sha256 hash32,
  provider_state jsonb NOT NULL DEFAULT '{}',
  state text NOT NULL CHECK (state IN ('ready','open','confirmed')),
  basis text CHECK (basis IN ('new','refused','absent')),
  refusal jsonb,
  resent boolean NOT NULL DEFAULT false,
  run_id uuid, send_id uuid, attempt_id uuid,
  opened_at timestamptz, settled_at timestamptz,
  remote_id text, remote_url text, anchor jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, destination_id, position),
  CONSTRAINT ck_send_role CHECK ((position = 0) = (role = 'main')),
  CONSTRAINT ck_send_basis CHECK ((state = 'ready') = (basis IS NOT NULL)),
  CONSTRAINT ck_send_open CHECK (state <> 'open' OR (send_id IS NOT NULL AND opened_at IS NOT NULL)),
  CONSTRAINT ck_send_confirmed CHECK (state <> 'confirmed' OR remote_id IS NOT NULL),
  CONSTRAINT ck_send_resent CHECK (NOT (resent AND state = 'ready')),
  CONSTRAINT ck_send_text CHECK ((rendered_text IS NULL) = (rendered_sha256 IS NULL))
);

-- A re-send that is being prepared. Its write-ahead swaps it into the record.
CREATE TABLE destination_resends (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  destination_id uuid NOT NULL,
  position smallint NOT NULL,
  send_id uuid NOT NULL,
  run_id uuid NOT NULL,
  settings jsonb NOT NULL,
  media jsonb NOT NULL CHECK (jsonb_typeof(media) = 'array'),
  content_hash hash32 NOT NULL,
  frozen_at timestamptz NOT NULL,
  rendered_text text NOT NULL, rendered_sha256 hash32 NOT NULL,
  provider_state jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, destination_id, position),
  FOREIGN KEY (workspace_id, destination_id, position) REFERENCES destination_sends ON DELETE CASCADE
);

ALTER TABLE destination_sends ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON destination_sends
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());
ALTER TABLE destination_resends ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON destination_resends
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());

CREATE TRIGGER trg_destination_sends_updated BEFORE UPDATE ON destination_sends
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- The send a person agreed to repeat (ADR-0108).
ALTER TABLE post_destinations ADD COLUMN resend_send_id uuid;

ALTER TABLE post_destinations ADD CONSTRAINT fk_dest_account_provider
  FOREIGN KEY (workspace_id, social_account_id, provider) REFERENCES social_accounts (workspace_id, id, provider)
  NOT VALID;
ALTER TABLE post_destinations VALIDATE CONSTRAINT fk_dest_account_provider;

CREATE FUNCTION pg_temp.media_refs(p_items jsonb, p_position smallint) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'id', m -> 'assetId', 'sha256', m -> 'sha256', 'mime', m -> 'mime', 'bytes', m -> 'bytes',
           'width', m -> 'width', 'height', m -> 'height', 'durationMs', m -> 'durationMs',
           'altText', m -> 'altText', 'aiGenerated', m -> 'aiGenerated')) ORDER BY n), '[]')
    FROM jsonb_array_elements(p_items) i, jsonb_array_elements(i -> 'media') WITH ORDINALITY AS x(m, n)
   WHERE (i ->> 'position')::int = p_position
$$;

-- An attempt without a position belongs to the main post. A part that an edit took away may still have attempts.
CREATE TEMP TABLE parts AS
SELECT d.workspace_id, d.id AS destination_id, p.position, i.role, i.state AS item_state, d.state AS dest_state,
       d.state_reason, d.post_id, d.social_account_id, d.provider, d.publish_type, d.frozen_post_version, d.frozen_at,
       d.published_at, d.provider_state,
       CASE WHEN p.position = 0 THEN coalesce(i.remote_id, d.remote_id) ELSE i.remote_id END AS remote_id,
       CASE WHEN p.position = 0 THEN coalesce(i.remote_url, d.remote_url) ELSE i.remote_url END AS remote_url,
       i.anchor, i.rendered_text, i.rendered_sha256, i.send_started_at, i.confirmed_at,
       p.position = coalesce((SELECT min(c.position) FROM destination_items c
                               WHERE c.workspace_id = d.workspace_id AND c.destination_id = d.id
                                 AND c.state NOT IN ('confirmed','skipped')), 0) AS is_current
  FROM (SELECT workspace_id, destination_id, position FROM destination_items
        UNION
        SELECT workspace_id, destination_id, coalesce(item_position, 0::smallint) FROM publish_attempts
         WHERE kind = 'publish' AND public_send_at IS NOT NULL
        UNION
        SELECT workspace_id, id, 0::smallint FROM post_destinations
         WHERE remote_id IS NOT NULL OR state IN ('verifying','unconfirmed')) p
  JOIN post_destinations d ON d.workspace_id = p.workspace_id AND d.id = p.destination_id
  LEFT JOIN destination_items i ON i.workspace_id = p.workspace_id AND i.destination_id = p.destination_id
       AND i.position = p.position;

-- A check is an attempt too, and doesn't count.
CREATE TEMP TABLE sent AS
SELECT a.workspace_id, a.destination_id, coalesce(a.item_position, 0::smallint) AS position, a.id, a.post_version,
       a.public_send_at, a.outcome, a.error_code, a.error_message, a.retry_after, a.finished_at,
       coalesce(a.outcome IN ('permanent','rate_limited','retry_not_sent'), false) AS refused,
       row_number() OVER part AS back,
       array_agg(a.outcome) OVER (PARTITION BY a.workspace_id, a.destination_id, coalesce(a.item_position, 0::smallint)) AS outcomes,
       bool_or(coalesce(a.outcome NOT IN ('permanent','rate_limited','retry_not_sent'), true))
         OVER (part ROWS BETWEEN 1 FOLLOWING AND UNBOUNDED FOLLOWING) AS unclear_before
  FROM publish_attempts a
 WHERE a.kind = 'publish' AND a.public_send_at IS NOT NULL
WINDOW part AS (PARTITION BY a.workspace_id, a.destination_id, coalesce(a.item_position, 0::smallint)
                ORDER BY a.attempt_no DESC);

-- These refusals don't prove that nothing went out: the next try asks YouTube and Instagram first, and LinkedIn doesn't say.
CREATE TEMP TABLE judged AS
SELECT p.*, s.id AS attempt_id, s.post_version AS sent_version, s.public_send_at, s.outcome, s.error_code,
       s.error_message, s.retry_after, s.finished_at, coalesce(s.unclear_before, false) AS unclear_before,
       CASE
         WHEN p.item_state = 'confirmed' OR (p.position = 0 AND p.dest_state = 'published' AND p.remote_id IS NOT NULL)
           THEN 'confirmed'
         WHEN p.item_state = 'unconfirmed'
           -- A refusal that is tried again leaves the item in flight until the next claim.
           OR (p.item_state = 'sending' AND NOT (p.is_current AND p.dest_state = 'retry_wait'))
           OR (p.is_current AND p.dest_state IN ('verifying','unconfirmed')) THEN 'open'
         WHEN s.unclear_before THEN 'open'
         WHEN p.is_current AND p.dest_state = 'retry_wait' AND p.state_reason = 'absent_verified' THEN 'absent'
         WHEN s.refused AND ((p.provider = 'youtube' AND 'rate_limited' = ANY (s.outcomes))
           OR (p.provider IN ('instagram','linkedin') AND 'retry_not_sent' = ANY (s.outcomes))) THEN 'unproven'
         WHEN s.refused THEN 'refused'
         WHEN s.id IS NOT NULL THEN 'open'
         WHEN p.item_state = 'skipped' THEN 'skipped'
         ELSE 'new'
       END AS verdict
  FROM parts p
  LEFT JOIN sent s ON s.workspace_id = p.workspace_id AND s.destination_id = p.destination_id
                  AND s.position = p.position AND s.back = 1;

INSERT INTO destination_sends (workspace_id, destination_id, position, role, social_account_id, provider, publish_type,
  settings, media, content_hash, frozen_at, rendered_text, rendered_sha256, provider_state, state, basis, refusal,
  resent, send_id, attempt_id, opened_at, settled_at, remote_id, remote_url, anchor)
SELECT j.workspace_id, j.destination_id, j.position,
       coalesce(j.role, CASE WHEN j.position = 0 THEN 'main' ELSE 'thread' END), j.social_account_id, j.provider, j.publish_type,
       shown.destination -> 'settings',
       CASE WHEN shown.variant IS NOT NULL THEN pg_temp.media_refs(shown.variant -> 'items', j.position) END,
       h.content_hash, CASE WHEN of.version = j.frozen_post_version THEN j.frozen_at END,
       CASE WHEN of.version = j.frozen_post_version THEN j.rendered_text END,
       CASE WHEN of.version = j.frozen_post_version THEN j.rendered_sha256 END,
       CASE WHEN j.verdict IN ('open','unproven','refused','absent') AND j.is_current THEN j.provider_state ELSE '{}' END,
       CASE WHEN j.verdict = 'unproven' THEN 'open' WHEN j.verdict IN ('confirmed','open') THEN j.verdict ELSE 'ready' END,
       CASE WHEN j.verdict NOT IN ('confirmed','open','unproven') THEN j.verdict END,
       CASE WHEN j.verdict IN ('refused','unproven') THEN jsonb_strip_nulls(jsonb_build_object(
         'kind', CASE j.outcome WHEN 'retry_not_sent' THEN 'transient' ELSE j.outcome END,
         'code', j.error_code, 'message', j.error_message, 'retryAt', j.retry_after,
         'unproven', CASE WHEN j.verdict = 'unproven' THEN true END)) END,
       j.verdict = 'open' AND j.unclear_before,
       CASE WHEN j.verdict IN ('confirmed','open','unproven') THEN gen_random_uuid() END,
       j.attempt_id,
       CASE WHEN j.verdict IN ('confirmed','open')
            THEN coalesce(j.public_send_at, j.send_started_at, j.published_at, now())
            WHEN j.verdict IN ('refused','unproven','absent') THEN j.public_send_at END,
       CASE WHEN j.verdict <> 'open' THEN coalesce(j.confirmed_at, j.published_at, j.finished_at) END,
       CASE WHEN j.verdict = 'confirmed' THEN j.remote_id END,
       CASE WHEN j.verdict = 'confirmed' THEN j.remote_url END,
       CASE WHEN j.verdict = 'confirmed' THEN j.anchor END
  FROM judged j
  CROSS JOIN LATERAL (SELECT CASE WHEN j.verdict IN ('open','unproven') AND j.sent_version IS NOT NULL THEN j.sent_version
                                  ELSE j.frozen_post_version END AS version) of
  LEFT JOIN revision_destinations h ON h.workspace_id = j.workspace_id AND h.post_id = j.post_id
        AND h.post_version = of.version AND h.social_account_id = j.social_account_id
        AND h.publish_type = j.publish_type
  LEFT JOIN post_revisions r ON r.workspace_id = j.workspace_id AND r.post_id = j.post_id
        AND r.post_version = of.version
  LEFT JOIN LATERAL (
    SELECT d.value AS destination, v.value AS variant
      FROM jsonb_array_elements(r.snapshot -> 'destinations') d
      LEFT JOIN jsonb_array_elements(r.snapshot -> 'variants') v ON v.value ->> 'id' = d.value ->> 'variantId'
     WHERE d.value ->> 'socialAccountId' = j.social_account_id::text
       AND d.value ->> 'publishType' = j.publish_type
     LIMIT 1) shown ON true
 WHERE j.verdict <> 'skipped';

DROP TABLE pg_temp.judged, pg_temp.sent, pg_temp.parts;
DROP FUNCTION pg_temp.media_refs(jsonb, smallint);

-- From here on only the broker says that a send has started.
REVOKE INSERT, UPDATE ON publish_attempts FROM kronaut_app;
GRANT INSERT (workspace_id, id, destination_id, attempt_no, kind, worker_id, post_version, started_at, finished_at,
  outcome, counted, item_position, http_status, provider_request_id, error_code, error_message, retry_after, remote_id,
  remote_url, anchor), UPDATE (finished_at, outcome, counted, item_position, http_status, provider_request_id,
  error_code, error_message, retry_after, remote_id, remote_url, anchor) ON publish_attempts TO kronaut_app;
GRANT SELECT (workspace_id, destination_id, position, role, social_account_id, provider, publish_type, settings, media,
  content_hash, frozen_at, rendered_text, rendered_sha256, state, basis, refusal, resent, run_id, send_id, attempt_id,
  opened_at, settled_at, remote_id, remote_url, anchor, created_at, updated_at) ON destination_sends TO kronaut_app;

GRANT SELECT, INSERT, DELETE, UPDATE (role, social_account_id, provider, publish_type, settings, media, content_hash, frozen_at,
  rendered_text, rendered_sha256, provider_state, state, basis, refusal, resent, run_id, send_id, attempt_id, opened_at,
  settled_at, remote_id, remote_url, anchor) ON destination_sends TO kronaut_broker;
GRANT SELECT, INSERT, DELETE, UPDATE (provider_state, run_id) ON destination_resends TO kronaut_broker;
GRANT SELECT, UPDATE (public_send_at) ON publish_attempts TO kronaut_broker;
GRANT SELECT, UPDATE (state, send_started_at) ON destination_items TO kronaut_broker;
GRANT SELECT (workspace_id, id, deleted_at), UPDATE (updated_at) ON posts TO kronaut_broker;
GRANT UPDATE (updated_at) ON post_destinations TO kronaut_broker;
GRANT SELECT ON instance_state TO kronaut_broker;
GRANT SELECT (workspace_id, id, storage_key, state, original_purged_at) ON media_assets TO kronaut_broker;

-- A confirmed re-send may have gone out after the backup was made (ADR-0108).
CREATE FUNCTION restore_end_resends()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE ended integer;
BEGIN
  UPDATE post_destinations SET resend_send_id = NULL WHERE resend_send_id IS NOT NULL;
  GET DIAGNOSTICS ended = ROW_COUNT;
  RETURN ended;
END $$;
REVOKE ALL ON FUNCTION restore_end_resends() FROM PUBLIC;

CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer; paused jsonb; hooks integer; resends integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine'
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  UPDATE workspaces SET deletion_requested_at = now() WHERE deletion_requested_at IS NOT NULL;
  DELETE FROM sessions;
  links := restore_end_review_links();
  paused := restore_pause_access();
  hooks := restore_pause_webhooks();
  resends := restore_end_resends();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored',
          jsonb_build_object('epoch', e, 'review_links_ended', links, 'webhooks_paused', hooks,
                             'resends_ended', resends) || paused);
  RETURN e;
END $$;
