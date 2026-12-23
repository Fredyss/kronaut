import { sql } from 'kysely';

// The list's twin of decide.ts, for a request aliased r: not voted on by this member, and not barred by self-approval.
export function decidableBy(userId: string) {
  return sql<boolean>`(
    NOT EXISTS (SELECT 1 FROM approval_decisions v
      WHERE v.workspace_id = r.workspace_id AND v.request_id = r.id AND v.user_id = ${userId})
    AND (
      coalesce(r.requested_by_user_id, (SELECT g.sponsor_user_id FROM access_grants g
        WHERE g.workspace_id = r.workspace_id AND g.id = r.requested_by_grant_id)) IS DISTINCT FROM ${userId}
      OR (r.policy_snapshot->'allow_self_approval' = 'true'::jsonb AND NOT EXISTS (
        SELECT 1 FROM post_destinations s
        JOIN social_accounts a ON a.workspace_id = s.workspace_id AND a.id = s.social_account_id
        WHERE s.workspace_id = r.workspace_id AND s.post_id = r.post_id AND s.state <> 'canceled'
          AND NOT coalesce((SELECT q.allow_self_approval FROM approval_policies q
            WHERE q.workspace_id = r.workspace_id AND (q.brand_id = a.brand_id OR q.brand_id IS NULL)
            ORDER BY q.brand_id NULLS LAST LIMIT 1), false)))))`;
}
