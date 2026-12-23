SET LOCAL lock_timeout = '5s';

-- ADR-0105: words in an image are text, so a post that uses an image with an agent's words is agent-written (ADR-0100).
CREATE FUNCTION trg_mark_agent_words() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE p uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.brand_images
     WHERE workspace_id = NEW.workspace_id AND media_asset_id = NEW.media_asset_id AND agent_words
  ) THEN
    RETURN NULL;
  END IF;
  IF TG_TABLE_NAME = 'item_media' THEN
    SELECT post_id INTO p FROM public.variant_items WHERE workspace_id = NEW.workspace_id AND id = NEW.item_id;
  ELSE
    SELECT post_id INTO p FROM public.post_destinations WHERE workspace_id = NEW.workspace_id AND id = NEW.destination_id;
  END IF;
  UPDATE public.posts SET agent_dirty = true WHERE workspace_id = NEW.workspace_id AND id = p AND NOT agent_dirty;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_agent_words AFTER INSERT OR UPDATE OF media_asset_id ON item_media
  FOR EACH ROW EXECUTE FUNCTION trg_mark_agent_words();

CREATE TRIGGER trg_agent_words AFTER INSERT OR UPDATE OF media_asset_id ON destination_media
  FOR EACH ROW EXECUTE FUNCTION trg_mark_agent_words();
