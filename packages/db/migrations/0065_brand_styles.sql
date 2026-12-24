SET LOCAL lock_timeout = '5s';

CREATE TABLE brand_logos (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT uuidv7(),
  brand_id uuid NOT NULL,
  storage_key text NOT NULL UNIQUE CHECK (storage_key ~ '^[0-9a-f]{64}\.png$'),
  sha256 hash32 NOT NULL,
  bytes bigint NOT NULL CHECK (bytes > 0),
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id),
  CONSTRAINT ux_brand_logos_brand UNIQUE (workspace_id, brand_id, id),
  FOREIGN KEY (workspace_id, brand_id) REFERENCES brands ON DELETE CASCADE
);

ALTER TABLE brand_logos ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON brand_logos USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, DELETE ON brand_logos TO kronaut_app;

CREATE TABLE brand_styles (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  brand_id uuid NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  logo_on_light_id uuid,
  logo_on_dark_id uuid,
  colour_main text NOT NULL CHECK (colour_main ~ '^#[0-9a-f]{6}$'),
  colour_accent text NOT NULL CHECK (colour_accent ~ '^#[0-9a-f]{6}$'),
  colour_light text NOT NULL CHECK (colour_light ~ '^#[0-9a-f]{6}$'),
  colour_dark text NOT NULL CHECK (colour_dark ~ '^#[0-9a-f]{6}$'),
  heading_font text NOT NULL CHECK (heading_font ~ '^[a-z0-9-]{1,40}$'),
  text_font text NOT NULL CHECK (text_font ~ '^[a-z0-9-]{1,40}$'),
  layouts text[] NOT NULL CHECK (cardinality(layouts) BETWEEN 1 AND 50),
  tone jsonb NOT NULL CHECK (octet_length(tone::text) <= 262144),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, brand_id),
  CONSTRAINT ck_brand_styles_logo CHECK (num_nonnulls(logo_on_light_id, logo_on_dark_id) > 0),
  FOREIGN KEY (workspace_id, brand_id) REFERENCES brands ON DELETE CASCADE,
  CONSTRAINT fk_brand_styles_logo_on_light FOREIGN KEY (workspace_id, brand_id, logo_on_light_id)
    REFERENCES brand_logos (workspace_id, brand_id, id),
  CONSTRAINT fk_brand_styles_logo_on_dark FOREIGN KEY (workspace_id, brand_id, logo_on_dark_id)
    REFERENCES brand_logos (workspace_id, brand_id, id)
);

ALTER TABLE brand_styles ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON brand_styles USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

GRANT SELECT, INSERT, UPDATE ON brand_styles TO kronaut_app;

CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON brand_styles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- The brand has no cascade: a deleted brand would take the mark of an agent's words off images that stay.
CREATE TABLE brand_images (
  workspace_id uuid NOT NULL REFERENCES workspaces ON DELETE CASCADE,
  media_asset_id uuid NOT NULL,
  brand_id uuid NOT NULL,
  style_version integer NOT NULL,
  layout text NOT NULL CHECK (layout ~ '^[a-z0-9-]{1,40}$'),
  layout_version integer NOT NULL,
  format text NOT NULL CHECK (format ~ '^[a-z0-9-]{1,40}$'),
  background text NOT NULL CHECK (background IN ('main','accent','light','dark')),
  texts jsonb NOT NULL CHECK (octet_length(texts::text) <= 16384),
  photo_id uuid,
  agent_words boolean NOT NULL DEFAULT false,
  words_grant_id uuid,
  created_by_user_id uuid, created_by_grant_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, media_asset_id),
  CONSTRAINT ck_brand_images_words CHECK (agent_words OR words_grant_id IS NULL),
  FOREIGN KEY (workspace_id, media_asset_id) REFERENCES media_assets ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, brand_id) REFERENCES brands,
  FOREIGN KEY (workspace_id, photo_id) REFERENCES media_assets ON DELETE SET NULL (photo_id)
);

CREATE INDEX ix_brand_images_photo ON brand_images (workspace_id, photo_id) WHERE photo_id IS NOT NULL;

ALTER TABLE brand_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON brand_images USING (workspace_id = app_workspace_id())
  WITH CHECK (workspace_id = app_workspace_id());

-- What an image shows never changes. The same image made again can only add the mark or a photo that was lost.
GRANT SELECT, INSERT, UPDATE (agent_words, words_grant_id, photo_id) ON brand_images TO kronaut_app;

CREATE FUNCTION trg_agent_words_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'the words of an agent stay with the agent that wrote them' USING ERRCODE = 'KR005';
END $$;

CREATE TRIGGER trg_agent_words_guard BEFORE UPDATE OF agent_words, words_grant_id ON brand_images
  FOR EACH ROW WHEN (OLD.agent_words
    AND (NOT NEW.agent_words OR NEW.words_grant_id IS DISTINCT FROM OLD.words_grant_id))
  EXECUTE FUNCTION trg_agent_words_guard();

-- The actor decides, so a grant can't write an image down as a person's words. A photo can be a brand image itself.
-- An agent's words without a grant are the words of several agents.
CREATE FUNCTION trg_brand_image_provenance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE photo record; writers uuid[]; several boolean;
BEGIN
  NEW.created_by_user_id := app_actor_id('user');
  NEW.created_by_grant_id := app_actor_id('grant');
  SELECT words_grant_id AS writer INTO photo FROM public.brand_images
   WHERE workspace_id = NEW.workspace_id AND media_asset_id = NEW.photo_id AND agent_words;
  several := (NEW.agent_words AND NEW.words_grant_id IS NULL) OR (FOUND AND photo.writer IS NULL);
  writers := ARRAY(SELECT DISTINCT w FROM unnest(ARRAY[
    CASE WHEN NEW.agent_words THEN NEW.words_grant_id END, NEW.created_by_grant_id, photo.writer]) w
    WHERE w IS NOT NULL);
  NEW.agent_words := several OR cardinality(writers) > 0;
  NEW.words_grant_id := CASE WHEN NOT several AND cardinality(writers) = 1 THEN writers[1] END;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_brand_image_provenance BEFORE INSERT ON brand_images
  FOR EACH ROW EXECUTE FUNCTION trg_brand_image_provenance();

-- ADR-0105: an image has the AI label of its photo, also when the photo gets the label later.
CREATE FUNCTION trg_label_brand_images() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.media_assets m
     SET ai_generated = true, ai_locked = m.ai_locked OR NEW.ai_locked, updated_at = now()
    FROM public.brand_images i
   WHERE i.workspace_id = NEW.workspace_id AND i.photo_id = NEW.id
     AND m.workspace_id = i.workspace_id AND m.id = i.media_asset_id
     AND (NOT m.ai_generated OR (NEW.ai_locked AND NOT m.ai_locked));
  RETURN NULL;
END $$;

CREATE TRIGGER trg_label_brand_images AFTER UPDATE OF ai_generated, ai_locked ON media_assets
  FOR EACH ROW WHEN (NEW.ai_generated AND (NOT OLD.ai_generated OR (NEW.ai_locked AND NOT OLD.ai_locked)))
  EXECUTE FUNCTION trg_label_brand_images();
