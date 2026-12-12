CREATE UNIQUE INDEX CONCURRENTLY ux_decision_reviewer_normalized ON approval_decisions
  (workspace_id, request_id, reviewer_email_normalized) WHERE approver_kind = 'reviewer';
