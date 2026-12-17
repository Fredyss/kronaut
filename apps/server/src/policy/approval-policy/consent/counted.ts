import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { ContentProof } from '../../../records/frozen-content/proof.ts';

export interface ConsentQuery {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly requestId: string | null;
  readonly proof: ContentProof;
}

export interface CountedConsent {
  readonly settings: unknown;
}

// ADR-0087: bound to a request, only that request's rows count; unbound, only schedule rows. A permanent
// failure after a row was given ends it, so the person consents again; any other outcome leaves it.
export async function countedConsent(
  trx: TenantDb,
  query: ConsentQuery,
): Promise<CountedConsent | undefined> {
  const base = trx
    .selectFrom('destination_consents as c')
    .select('c.settings')
    .where('c.workspace_id', '=', query.workspaceId)
    .where('c.destination_id', '=', query.destinationId)
    .where('c.content_hash', '=', query.proof.hash)
    .where('c.content_hash_v', '=', query.proof.v)
    .where(
      sql<boolean>`c.created_at > coalesce((
        select max(a.finished_at) from publish_attempts a
         where a.workspace_id = c.workspace_id and a.destination_id = c.destination_id
           and a.outcome = 'permanent'), '-infinity'::timestamptz)`,
    );
  const scoped =
    query.requestId === null
      ? base.where('c.via', '=', 'schedule')
      : base.where('c.request_id', '=', query.requestId);
  const row = await scoped
    .orderBy('c.created_at', 'desc')
    .orderBy('c.id', 'desc')
    .limit(1)
    .executeTakeFirst();
  return row === undefined ? undefined : { settings: row.settings };
}
