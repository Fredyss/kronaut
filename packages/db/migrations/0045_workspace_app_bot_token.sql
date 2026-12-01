ALTER TABLE provider_apps ADD COLUMN bot_username text;

ALTER TABLE provider_apps ADD CONSTRAINT ck_provider_apps_bot_username
  CHECK (bot_username IS NULL OR (bot_username ~ '^[A-Za-z][A-Za-z0-9_]{3,31}$' AND bot_token_ciphertext IS NOT NULL)) NOT VALID;

ALTER TABLE provider_apps VALIDATE CONSTRAINT ck_provider_apps_bot_username;

-- The existing workspace_app_update policy keeps these updates to the tenant's own rows, and the instance guard
-- trigger keeps them off instance rows (ADR-0075).
GRANT UPDATE (bot_token_ciphertext, bot_token_nonce, bot_token_wrapped_dek, bot_token_kek_version, bot_username)
  ON provider_apps TO kronaut_app;
