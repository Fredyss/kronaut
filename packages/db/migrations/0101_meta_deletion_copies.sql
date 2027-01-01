SET LOCAL lock_timeout = '5s';

-- A deletion request through Meta takes the link to a post, which can hold the account's name (ADR-0132). Nothing else
-- of a finished attempt changes.
CREATE OR REPLACE FUNCTION trg_attempt_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.finished_at IS NOT NULL
     AND NOT (NEW.remote_url IS NULL AND to_jsonb(NEW) - 'remote_url' = to_jsonb(OLD) - 'remote_url') THEN
    RAISE EXCEPTION 'finished attempts are immutable' USING ERRCODE = 'KR005';
  END IF;
  RETURN NEW;
END $$;

-- The broker removes the copies in the transaction that ends the channel, so a new connection finds none.
GRANT UPDATE (account_label, remote_url) ON post_destinations TO kronaut_broker;
GRANT UPDATE (remote_url) ON destination_items, publish_attempts TO kronaut_broker;
GRANT DELETE, SELECT (workspace_id, social_account_id) ON account_daily_metrics TO kronaut_broker;
GRANT DELETE, SELECT (workspace_id, destination_id) ON post_metric_snapshots, destination_metric_pulls
  TO kronaut_broker;
