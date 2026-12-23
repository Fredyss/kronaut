SET LOCAL lock_timeout = '5s';

ALTER TABLE account_groups ADD COLUMN saved_text_id uuid;

ALTER TABLE account_groups ADD CONSTRAINT fk_account_groups_saved_text FOREIGN KEY (workspace_id, saved_text_id)
  REFERENCES saved_texts ON DELETE SET NULL (saved_text_id) NOT VALID;

ALTER TABLE account_groups VALIDATE CONSTRAINT fk_account_groups_saved_text;

ALTER TABLE account_group_members ADD COLUMN settings jsonb;

ALTER TABLE account_group_members ADD CONSTRAINT ck_account_group_members_settings
  CHECK (jsonb_typeof(settings) = 'object' AND octet_length(settings::text) <= 4096) NOT VALID;

ALTER TABLE account_group_members VALIDATE CONSTRAINT ck_account_group_members_settings;
