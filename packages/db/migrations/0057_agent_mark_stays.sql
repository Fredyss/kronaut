SET LOCAL lock_timeout = '5s';
SET LOCAL app.actor = 'system';

-- A publish claim reads post_destinations before it locks a post, so waiting for one table while holding the other
-- could deadlock with it. Each try waits for one table while holding neither, then takes the other at once or lets go.
-- The tables take turns, because Postgres cancels an autovacuum only for a session that waits for it.
-- In a DO block, because the CI schema job runs migrations outside a transaction, where a plain LOCK TABLE fails.
DO $$
DECLARE
  give_up_at timestamptz := clock_timestamp() + interval '10 seconds';
  posts_first boolean := true;
BEGIN
  LOOP
    BEGIN
      IF posts_first THEN
        LOCK TABLE posts IN ACCESS EXCLUSIVE MODE;
        LOCK TABLE post_destinations IN ACCESS EXCLUSIVE MODE NOWAIT;
      ELSE
        LOCK TABLE post_destinations IN ACCESS EXCLUSIVE MODE;
        LOCK TABLE posts IN ACCESS EXCLUSIVE MODE NOWAIT;
      END IF;
      RETURN;
    EXCEPTION WHEN lock_not_available THEN
      IF clock_timestamp() > give_up_at THEN RAISE; END IF;
    END;
    posts_first := NOT posts_first;
    PERFORM pg_sleep(0.05);
  END LOOP;
END $$;

-- ADR-0100: once a grant changes a post's content, the post stays agent-written, so nothing clears agent_dirty.
CREATE OR REPLACE FUNCTION trg_agent_dirty_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'agent_dirty is never cleared' USING ERRCODE = 'KR005';
END $$;

-- A grant that only records a revision (a request, a schedule) wrote nothing, so the post's mark alone decides.
CREATE OR REPLACE FUNCTION trg_revision_provenance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE dirty boolean;
BEGIN
  NEW.created_by_user_id := app_actor_id('user');
  NEW.created_by_grant_id := app_actor_id('grant');
  SELECT agent_dirty INTO dirty FROM public.posts WHERE workspace_id = NEW.workspace_id AND id = NEW.post_id FOR UPDATE;
  NEW.agent_tainted := coalesce(dirty, false);
  RETURN NEW;
END $$;

-- trg_dest_guard marks a grant's other changes to a channel, but not whether the post goes out by itself.
CREATE TRIGGER trg_agent_dirty AFTER UPDATE OF delivery_mode ON post_destinations
  FOR EACH ROW WHEN (NEW.delivery_mode IS DISTINCT FROM OLD.delivery_mode)
  EXECUTE FUNCTION trg_mark_agent_dirty();

ALTER TABLE post_destinations ADD COLUMN agent_mark_exempt boolean NOT NULL DEFAULT false;

UPDATE posts p SET agent_dirty = true
 WHERE NOT p.agent_dirty AND EXISTS (
   SELECT 1 FROM post_destinations d
    WHERE d.workspace_id = p.workspace_id AND d.post_id = p.id
      AND (d.agent_content OR (
        SELECT r.agent_authored FROM revision_destinations r
         WHERE r.workspace_id = d.workspace_id AND r.post_id = d.post_id
           AND r.social_account_id = d.social_account_id AND r.publish_type = d.publish_type
         ORDER BY r.post_version DESC LIMIT 1)));

-- An approval can't be requested for a channel that has left draft, so one already on its way keeps the old check.
UPDATE post_destinations d SET agent_mark_exempt = true
  FROM posts p
 WHERE p.workspace_id = d.workspace_id AND p.id = d.post_id AND p.agent_dirty
   AND d.state NOT IN ('draft', 'canceled', 'published')
   AND NOT coalesce((
     SELECT r.agent_authored FROM revision_destinations r
      WHERE r.workspace_id = d.workspace_id AND r.post_id = d.post_id
        AND r.social_account_id = d.social_account_id AND r.publish_type = d.publish_type
      ORDER BY r.post_version DESC LIMIT 1), false);

CREATE FUNCTION trg_agent_mark_exempt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NOT OLD.agent_mark_exempt THEN
    RAISE EXCEPTION 'only the migration exempts a destination from the agent mark' USING ERRCODE = 'KR005';
  END IF;
  NEW.agent_mark_exempt := false;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_agent_mark_exempt_insert BEFORE INSERT ON post_destinations
  FOR EACH ROW WHEN (NEW.agent_mark_exempt) EXECUTE FUNCTION trg_agent_mark_exempt();
CREATE TRIGGER trg_agent_mark_exempt_update BEFORE UPDATE ON post_destinations
  FOR EACH ROW WHEN (NEW.agent_mark_exempt AND (NOT OLD.agent_mark_exempt OR NEW.state = 'draft'))
  EXECUTE FUNCTION trg_agent_mark_exempt();

CREATE OR REPLACE FUNCTION trg_revision_dest_agent() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev_hash bytea; prev_unsigned bytea; prev_flag boolean;
BEGIN
  SELECT agent_tainted INTO NEW.agent_authored FROM public.post_revisions
   WHERE workspace_id = NEW.workspace_id AND post_id = NEW.post_id AND post_version = NEW.post_version;
  NEW.agent_authored := coalesce(NEW.agent_authored, false);
  IF NEW.agent_authored AND EXISTS (
    SELECT 1 FROM public.post_destinations d
     WHERE d.workspace_id = NEW.workspace_id AND d.post_id = NEW.post_id
       AND d.social_account_id = NEW.social_account_id AND d.publish_type = NEW.publish_type AND d.agent_mark_exempt
  ) THEN
    SELECT content_hash, coalesce(unsigned_hash, content_hash), agent_authored INTO prev_hash, prev_unsigned, prev_flag
      FROM public.revision_destinations
     WHERE workspace_id = NEW.workspace_id AND post_id = NEW.post_id AND social_account_id = NEW.social_account_id
       AND publish_type = NEW.publish_type AND post_version < NEW.post_version
     ORDER BY post_version DESC LIMIT 1;
    NEW.agent_authored := (NOT prev_flag AND (prev_hash = NEW.content_hash
      OR prev_unsigned = coalesce(NEW.unsigned_hash, NEW.content_hash))) IS NOT TRUE;
  END IF;
  RETURN NEW;
END $$;
