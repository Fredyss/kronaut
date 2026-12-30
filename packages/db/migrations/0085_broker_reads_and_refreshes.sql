SET LOCAL lock_timeout = '5s';

GRANT UPDATE (refresh_lease_until, refresh_lease_owner) ON account_credentials TO kronaut_broker;
GRANT UPDATE (notified_at) ON channel_incidents TO kronaut_broker;
GRANT SELECT, INSERT, UPDATE (occurrences, last_seen_at, detail_code) ON provider_app_incidents TO kronaut_broker;
GRANT SELECT, INSERT, DELETE, UPDATE (state, short_url, link_id, error_code, attempts, clicks, clicks_read_at,
  clicks_due_at) ON short_links TO kronaut_broker;
GRANT SELECT ON post_destinations, revision_destinations, post_revisions TO kronaut_broker;
