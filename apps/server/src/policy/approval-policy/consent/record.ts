import type { TenantDb } from '@kronaut/db';
import type { ContentProof } from '../../../records/frozen-content/proof.ts';

export interface ConsentRecord {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly proof: ContentProof;
  readonly settings: unknown;
  readonly userId: string;
  readonly requestId: string | null;
}

export async function recordConsent(trx: TenantDb, record: ConsentRecord): Promise<void> {
  await trx
    .insertInto('destination_consents')
    .values({
      workspace_id: record.workspaceId,
      destination_id: record.destinationId,
      content_hash: record.proof.hash,
      content_hash_v: record.proof.v,
      settings: JSON.stringify(record.settings),
      via: record.requestId === null ? 'schedule' : 'approve',
      request_id: record.requestId,
      user_id: record.userId,
    })
    .execute();
}
