import type { TenantDb } from '@kronaut/db';

export interface SendKey {
  readonly workspaceId: string;
  readonly destinationId: string;
}

// Without the working state, which only the broker reads.
export function selectSends(trx: TenantDb, key: SendKey) {
  return trx
    .selectFrom('destination_sends')
    .select([
      'position',
      'role',
      'social_account_id',
      'provider',
      'publish_type',
      'content_hash',
      'frozen_at',
      'rendered_text',
      'state',
      'basis',
      'refusal',
      'resent',
      'send_id',
      'attempt_id',
      'opened_at',
      'settled_at',
      'remote_id',
      'remote_url',
      'anchor',
    ])
    .where('workspace_id', '=', key.workspaceId)
    .where('destination_id', '=', key.destinationId)
    .orderBy('position');
}

export type SendRow = Awaited<ReturnType<ReturnType<typeof selectSends>['execute']>>[number];
