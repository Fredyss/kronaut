CREATE INDEX CONCURRENTLY ix_secev_factor ON security_events (user_id, id DESC)
  WHERE kind IN ('user.second_factor_added','user.second_factor_replaced','user.second_factor_removed','cli.second_factor_cleared');
