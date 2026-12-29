SET LOCAL lock_timeout = '5s';

-- What the broker's actions for webhooks and the link shortener need (PRD-010, slice 2). Row-level security holds it
-- to one workspace. The app keeps its rights until the last slice.
GRANT SELECT, INSERT, DELETE ON webhook_endpoints TO kronaut_broker;
GRANT UPDATE (url, secret_ciphertext, secret_nonce, secret_wrapped_dek, kek_version, previous_secret_ciphertext,
  previous_secret_nonce, previous_secret_wrapped_dek, previous_secret_expires_at, consecutive_failures, failing_since)
  ON webhook_endpoints TO kronaut_broker;
GRANT SELECT ON webhook_deliveries, webhook_events TO kronaut_broker;
GRANT SELECT, INSERT, DELETE ON link_shorteners TO kronaut_broker;
GRANT UPDATE (base_url, domain, key_ciphertext, key_nonce, key_wrapped_dek, kek_version, aad_v)
  ON link_shorteners TO kronaut_broker;
GRANT INSERT ON audit_events TO kronaut_broker;
