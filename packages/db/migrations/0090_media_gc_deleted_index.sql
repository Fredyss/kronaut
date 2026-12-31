CREATE INDEX CONCURRENTLY ix_media_gc_deleted ON media_assets (deleted_at)
  WHERE deleted_at IS NOT NULL;
