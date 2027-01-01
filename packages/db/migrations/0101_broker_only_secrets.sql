SET LOCAL lock_timeout = '5s';

-- What the broker reads to decide which secret is used and where it goes, only the broker writes, and no sealed column
-- can be read by the app (ADR-0095, PRD-010 slice 6). A new column on these tables needs a grant of its own, except to
-- read social_accounts and short_links.
REVOKE ALL ON account_credentials, provider_apps, provider_app_keys, link_shorteners, short_links, webhook_endpoints
  FROM kronaut_app;
REVOKE INSERT, UPDATE, DELETE ON social_accounts FROM kronaut_app;

GRANT SELECT (workspace_id, id, social_account_id, kind, version, granted_scopes, access_expires_at,
              refresh_expires_at, refresh_lease_until, refresh_lease_owner, client_key_id, created_at, updated_at)
   ON account_credentials TO kronaut_app;
GRANT UPDATE (brand_id, location_id, saved_text_id, shorten_links) ON social_accounts TO kronaut_app;
GRANT SELECT (id, provider, instance_host, client_id, status, review_state, last_verified_at, created_at, updated_at,
              redirect_uri, workspace_id, bot_username, has_client_secret, has_bot_token)
   ON provider_apps TO kronaut_app;
GRANT SELECT (id, provider_app_id, kid, alg, public_jwk, status, created_at, updated_at)
   ON provider_app_keys TO kronaut_app;
GRANT SELECT (workspace_id, id, provider, base_url, domain, created_at, updated_at) ON link_shorteners TO kronaut_app;
GRANT SELECT ON short_links TO kronaut_app;
GRANT SELECT (workspace_id, id, url, description, events, previous_secret_expires_at, enabled, disabled_reason,
              consecutive_failures, failing_since, created_by_user_id, created_at, updated_at, paused_at),
      UPDATE (description, events, enabled, disabled_reason, consecutive_failures, failing_since, paused_at, updated_at)
   ON webhook_endpoints TO kronaut_app;

ALTER POLICY app_register ON provider_apps TO kronaut_broker;
ALTER POLICY app_health ON provider_apps TO kronaut_broker;
ALTER POLICY workspace_app_register ON provider_apps TO kronaut_broker;
ALTER POLICY workspace_app_update ON provider_apps TO kronaut_broker;

-- Upload sessions of sends from before the send records, which hold them since. updated_at stays, since clean-ups count
-- from it.
ALTER TABLE post_destinations DISABLE TRIGGER USER;
UPDATE post_destinations SET provider_state = '{}' WHERE provider_state <> '{}';
ALTER TABLE post_destinations ENABLE TRIGGER USER;
