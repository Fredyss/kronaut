CREATE UNIQUE INDEX CONCURRENTLY ux_acc_provider ON social_accounts (workspace_id, id, provider);
