SET LOCAL lock_timeout = '5s';

-- Set while a stored file is missing or has other bytes than its row names. A note, not a verdict: whoever wants to
-- use the file checks it again first.
ALTER TABLE media_assets ADD COLUMN damaged_at timestamptz;
ALTER TABLE media_renditions ADD COLUMN damaged_at timestamptz;
ALTER TABLE brand_logos ADD COLUMN damaged_at timestamptz;
GRANT UPDATE (damaged_at) ON brand_logos TO kronaut_app;

INSERT INTO destination_state_reasons VALUES ('failed','media_damaged');
