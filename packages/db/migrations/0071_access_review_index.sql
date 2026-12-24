CREATE INDEX CONCURRENTLY ix_secev_access_review ON security_events (user_id, id DESC)
  WHERE kind IN ('user.password_changed','user.password_reset','user.second_factor_added','user.second_factor_replaced','user.second_factor_removed','cli.second_factor_cleared','user.access_reviewed');
