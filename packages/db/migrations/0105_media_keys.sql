SET LOCAL lock_timeout = '5s';

-- media_keys: the fingerprint of each version of the media key, so a new key never quietly takes the place of a lost
-- one. media_encrypted: the newest version that every media file has reached; while it is empty, plain files from
-- before are still read (ADR-0124).
ALTER TABLE instance_state
  ADD COLUMN media_keys jsonb NOT NULL DEFAULT '{}'
    CONSTRAINT ck_instance_state_media_keys CHECK (jsonb_typeof(media_keys) = 'object'),
  ADD COLUMN media_encrypted integer
    CONSTRAINT ck_instance_state_media_encrypted CHECK (media_encrypted > 0);

-- Returns the fingerprint that is stored now. It never changes one that was stored before.
CREATE FUNCTION record_media_key(p_version integer, p_fingerprint bytea)
RETURNS bytea
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE known jsonb;
BEGIN
  IF p_version IS NULL OR p_version < 1 OR octet_length(p_fingerprint) IS DISTINCT FROM 32 THEN
    RAISE EXCEPTION 'not the fingerprint of a media key' USING ERRCODE = '22023';
  END IF;
  SELECT media_keys INTO known FROM instance_state FOR UPDATE;
  IF known IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  IF NOT known ? p_version::text THEN
    known := known || jsonb_build_object(p_version, encode(p_fingerprint, 'hex'));
    UPDATE instance_state SET media_keys = known;
  END IF;
  RETURN decode(known ->> p_version::text, 'hex');
END $$;

-- Once it is stored, nobody is given a plain file any more. It never goes back to an older version.
CREATE FUNCTION record_media_encrypted(p_version integer)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  UPDATE instance_state SET media_encrypted = greatest(media_encrypted, p_version)
   WHERE media_keys ? p_version::text;
  IF NOT FOUND THEN RAISE EXCEPTION 'media key unknown' USING ERRCODE = 'P0002'; END IF;
END $$;

-- For a key that is lost for good: the next start takes the key that is there then, and every file is looked at again.
CREATE FUNCTION forget_media_key(p_version integer)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  UPDATE instance_state SET media_keys = media_keys - p_version::text, media_encrypted = NULL
   WHERE media_keys ? p_version::text;
  IF NOT FOUND THEN RAISE EXCEPTION 'media key unknown' USING ERRCODE = 'P0002'; END IF;
  INSERT INTO security_events (kind, detail)
  VALUES ('cli.media_key_forgotten', jsonb_build_object('version', p_version));
END $$;

-- The storage keys that no row of any workspace names. It returns none while publishing is paused, for 7 days after a
-- release, and in a database that is younger than that, because a restore can still bring the rows.
CREATE FUNCTION unowned_media_keys(p_keys text[])
RETURNS TABLE (storage_key text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE since timestamptz := now() - interval '7 days';
BEGIN
  IF cardinality(p_keys) > 1000 THEN RAISE EXCEPTION 'at most 1000 storage keys' USING ERRCODE = '22023'; END IF;
  IF instance_paused()
     OR EXISTS (SELECT 1 FROM security_events e WHERE e.kind = 'instance.released' AND e.occurred_at > since)
     OR NOT EXISTS (SELECT 1 FROM organizations o WHERE o.created_at < since) THEN
    RETURN;
  END IF;
  RETURN QUERY SELECT k.key FROM unnest(p_keys) AS k(key)
    WHERE NOT EXISTS (SELECT 1 FROM media_assets a WHERE a.storage_key = k.key)
      AND NOT EXISTS (SELECT 1 FROM media_renditions r WHERE r.storage_key = k.key)
      AND NOT EXISTS (SELECT 1 FROM brand_logos l WHERE l.storage_key = k.key);
END $$;

REVOKE ALL ON FUNCTION record_media_key(integer, bytea), record_media_encrypted(integer), forget_media_key(integer),
  unowned_media_keys(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION record_media_key(integer, bytea), record_media_encrypted(integer),
  unowned_media_keys(text[]) TO kronaut_app;
GRANT EXECUTE ON FUNCTION forget_media_key(integer) TO kronaut_operator;

-- A backup can bring plain files, or files from before a newer key, so all are looked at again after a restore.
CREATE OR REPLACE FUNCTION instance_mark_restored()
RETURNS integer
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE e integer; links integer; paused jsonb; hooks integer; resends integer;
BEGIN
  LOCK TABLE sessions IN EXCLUSIVE MODE;
  UPDATE instance_state SET restore_epoch = restore_epoch + 1, publishing_paused = true,
         paused_reason = 'restore_quarantine', media_encrypted = NULL
  RETURNING restore_epoch INTO e;
  IF e IS NULL THEN RAISE EXCEPTION 'instance_state missing' USING ERRCODE = 'P0002'; END IF;
  UPDATE workspaces SET deletion_requested_at = now() WHERE deletion_requested_at IS NOT NULL;
  DELETE FROM sessions;
  DELETE FROM media_checks;
  UPDATE workspace_media_settings SET paused_at = coalesce(paused_at, now()) WHERE clear_after_days IS NOT NULL;
  UPDATE media_assets SET original_removed_at = now()
   WHERE original_purged_at IS NOT NULL AND original_removed_at IS NULL;
  links := restore_end_review_links();
  paused := restore_pause_access();
  hooks := restore_pause_webhooks();
  resends := restore_end_resends();
  INSERT INTO security_events (kind, detail)
  VALUES ('instance.restored',
          jsonb_build_object('epoch', e, 'review_links_ended', links, 'webhooks_paused', hooks,
                             'resends_ended', resends) || paused);
  RETURN e;
END $$;
