SET LOCAL lock_timeout = '5s';

-- When the comments under a live post are read, and the key that names them (PRD-021). Only the broker writes here.
CREATE TABLE audience_reads (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  destination_id uuid NOT NULL,
  record_key bytea NOT NULL CHECK (octet_length(record_key) = 32),
  next_read_at timestamptz,
  failures smallint NOT NULL DEFAULT 0 CHECK (failures >= 0),
  lease_id uuid, lease_until timestamptz,
  last_outcome text CHECK (last_outcome IN ('complete','partial','failed','rate_limited','reconnect','post_gone')),
  last_complete_at timestamptz,
  more_on_network boolean NOT NULL DEFAULT false,
  PRIMARY KEY (workspace_id, destination_id),
  FOREIGN KEY (workspace_id, destination_id) REFERENCES post_destinations ON DELETE CASCADE,
  CONSTRAINT ck_audience_lease CHECK ((lease_id IS NULL) = (lease_until IS NULL)),
  CONSTRAINT ck_audience_ended CHECK (next_read_at IS NOT NULL OR last_outcome IS NULL OR last_outcome = 'post_gone')
);

-- A comment that someone wrote on the network, for as long as the network shows it (ADR-0130). remote_key stays after
-- the rest is emptied, so that a comment that comes back is known.
CREATE TABLE audience_comments (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  destination_id uuid NOT NULL,
  social_account_id uuid NOT NULL,
  remote_key hash32 NOT NULL,
  remote_id text,
  parent_id uuid,
  own boolean NOT NULL,
  author_name text CHECK (length(author_name) <= 200),
  author_remote_id text,
  body text CHECK (length(body) <= 10000),
  version integer NOT NULL DEFAULT 1,
  written_at timestamptz,
  first_seen_at timestamptz NOT NULL,
  seen_at timestamptz NOT NULL,
  changed_at timestamptz,
  covered_epoch integer,
  done_at timestamptz, done_by uuid,
  emptied_at timestamptz,
  emptied_reason text CHECK (emptied_reason IN ('gone','not_seen','post_gone','post_deleted','channel_wiped','removed')),
  PRIMARY KEY (workspace_id, id),
  CONSTRAINT ux_audience_comment UNIQUE (workspace_id, destination_id, remote_key),
  FOREIGN KEY (workspace_id, destination_id) REFERENCES post_destinations ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, social_account_id) REFERENCES social_accounts ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, parent_id) REFERENCES audience_comments ON DELETE CASCADE,
  CONSTRAINT ck_audience_emptied CHECK (CASE WHEN emptied_at IS NULL
    THEN emptied_reason IS NULL AND num_nulls(remote_id, body, written_at) = 0
    ELSE emptied_reason IS NOT NULL AND num_nonnulls(remote_id, author_name, author_remote_id, body, written_at) = 0 END),
  CONSTRAINT ck_audience_done CHECK (done_by IS NULL OR done_at IS NOT NULL)
);

CREATE INDEX ix_audience_channel ON audience_comments (workspace_id, social_account_id);
CREATE INDEX ix_audience_parent ON audience_comments (workspace_id, parent_id);
CREATE INDEX ix_audience_seen ON audience_comments (workspace_id, seen_at) WHERE emptied_at IS NULL;

ALTER TABLE audience_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON audience_reads
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());
ALTER TABLE audience_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON audience_comments
  USING (workspace_id = app_workspace_id()) WITH CHECK (workspace_id = app_workspace_id());

-- Whoever empties a comment only says so and why. The app may do that and nothing else, so it can't fill one again.
CREATE FUNCTION trg_audience_comment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.emptied_reason = 'removed' AND NEW.emptied_reason IS DISTINCT FROM 'removed' THEN
    RAISE EXCEPTION 'a comment that a member removed stays empty' USING ERRCODE = 'KR005';
  END IF;
  IF NEW.emptied_at IS NOT NULL THEN
    NEW.remote_id := NULL;
    NEW.author_name := NULL;
    NEW.author_remote_id := NULL;
    NEW.body := NULL;
    NEW.written_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_audience_comment_guard BEFORE UPDATE ON audience_comments
  FOR EACH ROW EXECUTE FUNCTION trg_audience_comment_guard();

GRANT SELECT (workspace_id, destination_id, next_read_at, failures, lease_until, last_outcome, last_complete_at,
  more_on_network) ON audience_reads TO kronaut_app;
GRANT SELECT (workspace_id, id, destination_id, social_account_id, parent_id, own, author_name, body, version,
  written_at, first_seen_at, seen_at, changed_at, covered_epoch, done_at, done_by, emptied_at, emptied_reason),
  UPDATE (done_at, done_by, emptied_at, emptied_reason) ON audience_comments TO kronaut_app;

GRANT SELECT, INSERT, UPDATE (next_read_at, failures, lease_id, lease_until, last_outcome, last_complete_at,
  more_on_network) ON audience_reads TO kronaut_broker;
GRANT SELECT, INSERT, UPDATE (remote_id, parent_id, own, author_name, author_remote_id, body, version, written_at,
  seen_at, changed_at, covered_epoch, done_at, done_by, emptied_at, emptied_reason)
  ON audience_comments TO kronaut_broker;
