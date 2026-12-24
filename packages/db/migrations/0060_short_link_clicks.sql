ALTER TABLE short_links
  ADD COLUMN clicks bigint,
  ADD COLUMN clicks_read_at timestamptz,
  ADD COLUMN clicks_due_at timestamptz;

ALTER TABLE short_links ADD CONSTRAINT ck_short_links_clicks
  CHECK (clicks >= 0 AND (clicks IS NULL) = (clicks_read_at IS NULL)) NOT VALID;

ALTER TABLE short_links VALIDATE CONSTRAINT ck_short_links_clicks;
