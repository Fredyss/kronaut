SET LOCAL lock_timeout = '5s';

-- The credential broker's role (ADR-0095). It starts with no grant at all: each action brings the grants it needs, and
-- TEN-04 and TEN-05 in test/privileges.sql hold the exact list. Its login comes from postgres-init or `kronaut migrate`.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kronaut_broker') THEN
    CREATE ROLE kronaut_broker NOLOGIN;
  END IF;
  -- A database restored from a backup allows everyone temporary tables again (see v1.sql for why nobody may have them).
  EXECUTE format('REVOKE TEMPORARY ON DATABASE %I FROM PUBLIC', current_database());
  IF has_database_privilege('kronaut_broker', current_database(), 'TEMPORARY') THEN
    RAISE EXCEPTION 'kronaut_broker can create temporary tables; revoke TEMPORARY on this database from PUBLIC as its owner';
  END IF;
END $$;
