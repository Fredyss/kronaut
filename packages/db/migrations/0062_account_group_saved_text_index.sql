CREATE INDEX CONCURRENTLY ix_account_groups_saved_text ON account_groups (workspace_id, saved_text_id) WHERE saved_text_id IS NOT NULL;
