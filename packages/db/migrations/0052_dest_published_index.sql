CREATE INDEX CONCURRENTLY ix_dest_published ON post_destinations (workspace_id, published_at)
  WHERE state = 'published';
