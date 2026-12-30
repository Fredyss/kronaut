SET LOCAL lock_timeout = '5s';

CREATE POLICY operator_append ON security_events FOR INSERT TO kronaut_operator
  WITH CHECK (starts_with(kind, 'cli.provider_app_') OR starts_with(kind, 'cli.signing_key_'));
GRANT INSERT (kind, detail) ON security_events TO kronaut_operator;
