SET LOCAL lock_timeout = '5s';

INSERT INTO destination_state_reasons VALUES ('retry_wait','part_waiting');

ALTER TABLE variant_items ADD COLUMN delay_minutes smallint;

ALTER TABLE variant_items ADD CONSTRAINT ck_variant_items_delay
  CHECK (delay_minutes IS NULL OR (delay_minutes BETWEEN 1 AND 1440 AND role <> 'main')) NOT VALID;

ALTER TABLE variant_items VALIDATE CONSTRAINT ck_variant_items_delay;

ALTER TABLE destination_items ADD COLUMN delay_minutes smallint;

ALTER TABLE destination_items ADD CONSTRAINT ck_destination_items_delay
  CHECK (delay_minutes IS NULL OR (delay_minutes BETWEEN 1 AND 1440 AND role <> 'main')) NOT VALID;

ALTER TABLE destination_items VALIDATE CONSTRAINT ck_destination_items_delay;

-- ADR-0104: sending the rest later keeps the post's planned time, so the approved-slot CHECK can't see the new one.
CREATE FUNCTION trg_dest_rest_approval() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'an approval covers no part more than 7 days after the main post' USING ERRCODE = 'KR004';
END $$;
CREATE TRIGGER trg_dest_rest_approval BEFORE UPDATE OF state, run_at ON post_destinations
  FOR EACH ROW WHEN (NEW.state = 'scheduled' AND NEW.approval_request_id IS NOT NULL
    AND NEW.published_at IS NOT NULL AND NEW.run_at > NEW.published_at + interval '168 hours')
  EXECUTE FUNCTION trg_dest_rest_approval();
