CREATE INDEX CONCURRENTLY ix_comments_parent ON comments (workspace_id, parent_id)
  WHERE parent_id IS NOT NULL;
