CREATE INDEX CONCURRENTLY ix_comments_item ON comments (workspace_id, item_id)
  WHERE item_id IS NOT NULL;
