CREATE INDEX CONCURRENTLY ix_item_media_cover ON item_media (workspace_id, cover_asset_id)
  WHERE cover_asset_id IS NOT NULL;
