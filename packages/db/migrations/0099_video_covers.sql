SET LOCAL lock_timeout = '5s';

-- ADR-0129: the picture people see before they play a video. It belongs to the video in the post, like its alt text.
ALTER TABLE item_media ADD COLUMN cover_asset_id uuid;

ALTER TABLE item_media ADD CONSTRAINT fk_item_media_cover FOREIGN KEY (workspace_id, cover_asset_id)
  REFERENCES media_assets NOT VALID;

ALTER TABLE item_media VALIDATE CONSTRAINT fk_item_media_cover;

-- Pictures taken out of a video, with their time. The app writes a row only with the picture it took, never from input.
CREATE TABLE media_stills (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  image_id uuid NOT NULL,
  video_id uuid NOT NULL,
  at_ms integer NOT NULL CHECK (at_ms >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, image_id, video_id),
  FOREIGN KEY (workspace_id, image_id) REFERENCES media_assets ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, video_id) REFERENCES media_assets ON DELETE CASCADE
);

CREATE INDEX ix_media_stills_video ON media_stills (workspace_id, video_id);

ALTER TABLE media_stills ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON media_stills USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT ON media_stills TO kronaut_app;

-- A picture has the AI label of its video, also when the video gets the label later, as a brand image has its photo's.
CREATE FUNCTION trg_label_media_stills() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- In the order in which a draft locks its pictures, so that the two cannot block each other.
  PERFORM 1 FROM public.media_assets m
     JOIN public.media_stills s ON s.workspace_id = m.workspace_id AND s.image_id = m.id
    WHERE s.workspace_id = NEW.workspace_id AND s.video_id = NEW.id
    ORDER BY m.id FOR NO KEY UPDATE OF m;
  UPDATE public.media_assets m
     SET ai_generated = true, ai_locked = m.ai_locked OR NEW.ai_locked, updated_at = now()
    FROM public.media_stills s
   WHERE s.workspace_id = NEW.workspace_id AND s.video_id = NEW.id
     AND m.workspace_id = s.workspace_id AND m.id = s.image_id
     AND (NOT m.ai_generated OR (NEW.ai_locked AND NOT m.ai_locked));
  RETURN NULL;
END $$;

CREATE TRIGGER trg_label_media_stills AFTER UPDATE OF ai_generated, ai_locked ON media_assets
  FOR EACH ROW WHEN (NEW.ai_generated AND (NOT OLD.ai_generated OR (NEW.ai_locked AND NOT OLD.ai_locked)))
  EXECUTE FUNCTION trg_label_media_stills();

-- ADR-0105: an agent's words in a cover are text of the post too.
CREATE OR REPLACE FUNCTION trg_mark_agent_words() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE p uuid; images uuid[] := ARRAY[NEW.media_asset_id]; words record;
BEGIN
  IF TG_TABLE_NAME = 'item_media' THEN
    images := images || NEW.cover_asset_id;
  END IF;
  FOR words IN SELECT words_grant_id AS writer FROM public.brand_images
                WHERE workspace_id = NEW.workspace_id AND media_asset_id = ANY (images) AND agent_words LOOP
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
  END LOOP;
  RETURN NULL;
END $$;

DROP TRIGGER trg_agent_words ON item_media;

CREATE TRIGGER trg_agent_words AFTER INSERT OR UPDATE OF media_asset_id, cover_asset_id ON item_media
  FOR EACH ROW EXECUTE FUNCTION trg_mark_agent_words();
