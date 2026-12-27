import type { TenantDb } from '@kronaut/db';

export function auditsAbout(trx: TenantDb, resourceId: string) {
  return trx
    .selectFrom('audit_events')
    .select([
      'workspace_id',
      'actor_kind',
      'surface',
      'action',
      'resource_kind',
      'social_account_ids',
      'error_code',
      'args_summary',
      'decision',
      'policy_version',
      'correlation_id',
      'request_id',
    ])
    .where('resource_id', '=', resourceId)
    .orderBy('occurred_at')
    .orderBy('id')
    .execute();
}
