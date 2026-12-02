CREATE INDEX CONCURRENTLY ix_dest_standing ON post_destinations (workspace_id, standing_approval_id)
  WHERE standing_approval_id IS NOT NULL;
