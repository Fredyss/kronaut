SET LOCAL lock_timeout = '5s';

-- ADR-0105: words in an image are text, so a post that uses an image with an agent's words is agent-written (ADR-0100).
-- A standing approval covers the words of its own agent only (ADR-0084), so words of any other agent count as its edit.
CREATE FUNCTION trg_mark_agent_words() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE p uuid; words record;
BEGIN
  SELECT words_grant_id AS writer INTO words FROM public.brand_images
   WHERE workspace_id = NEW.workspace_id AND media_asset_id = NEW.media_asset_id AND agent_words;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  IF TG_TABLE_NAME = 'item_media' THEN
    SELECT post_id INTO p FROM public.variant_items WHERE workspace_id = NEW.workspace_id AND id = NEW.item_id;
  ELSE
    SELECT post_id INTO p FROM public.post_destinations WHERE workspace_id = NEW.workspace_id AND id = NEW.destination_id;
  END IF;
  UPDATE public.posts
     SET agent_dirty = true,
         other_key_edited = other_key_edited OR created_by_grant_id IS DISTINCT FROM words.writer
   WHERE workspace_id = NEW.workspace_id AND id = p
     AND (NOT agent_dirty OR (NOT other_key_edited AND created_by_grant_id IS DISTINCT FROM words.writer));
  RETURN NULL;
END $$;

CREATE TRIGGER trg_agent_words AFTER INSERT OR UPDATE OF media_asset_id ON item_media
  FOR EACH ROW EXECUTE FUNCTION trg_mark_agent_words();

CREATE TRIGGER trg_agent_words AFTER INSERT OR UPDATE OF media_asset_id ON destination_media
  FOR EACH ROW EXECUTE FUNCTION trg_mark_agent_words();
