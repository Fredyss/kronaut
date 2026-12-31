import type { TenantDb } from '@kronaut/db';
import { newConfirmationCode, requestHash, subjectHmac } from './signed-request.ts';

export interface Received {
  readonly id: string;
  readonly kind: string;
  readonly provider: string;
  readonly confirmation_code: string | null;
  readonly completed_at: Date | null;
}

export interface Incoming {
  readonly provider: string;
  readonly kind: 'deletion' | 'deauthorize';
  readonly signedRequest: string;
}

export async function insertRequest(
  trx: TenantDb,
  values: Incoming & { readonly userId: string; readonly subjectKey: Uint8Array },
): Promise<Received> {
  const hash = requestHash(values.signedRequest);
  const columns = ['id', 'kind', 'provider', 'confirmation_code', 'completed_at'] as const;
  const inserted = await trx
    .insertInto('meta_lifecycle_requests')
    .values({
      provider: values.provider,
      kind: values.kind,
      request_hash: hash,
      subject_hmac: subjectHmac(values.subjectKey, values.userId),
      subject_id: values.userId,
      confirmation_code: values.kind === 'deletion' ? newConfirmationCode() : null,
    })
    .onConflict((oc) => oc.columns(['provider', 'kind', 'request_hash']).doNothing())
    .returning(columns)
    .executeTakeFirst();
  return (
    inserted ??
    (await trx
      .selectFrom('meta_lifecycle_requests')
      .select(columns)
      .where('provider', '=', values.provider)
      .where('kind', '=', values.kind)
      .where('request_hash', '=', hash)
      .executeTakeFirstOrThrow())
  );
}

// A person who asks again after their data is gone matches no channel, or only one that is already empty. The page then
// says what the last request before it deleted. One that came only after this one was done says nothing about it.
export async function readDeletionRequest(trx: TenantDb, code: string) {
  const request = await trx
    .selectFrom('meta_lifecycle_requests')
    .select(['provider', 'subject_hmac', 'completed_at', 'matched'])
    .where('confirmation_code', '=', code)
    .executeTakeFirst();
  if (request === undefined || request.completed_at === null || request.matched > 0) return request;
  const earlier = await trx
    .selectFrom('meta_lifecycle_requests')
    .select('matched')
    .where('provider', '=', request.provider)
    .where('kind', '=', 'deletion')
    .where('subject_hmac', '=', request.subject_hmac)
    .where('completed_at', 'is not', null)
    .where('received_at', '<', request.completed_at)
    .where('matched', '>', 0)
    .orderBy('completed_at', 'desc')
    .limit(1)
    .executeTakeFirst();
  return { ...request, matched: earlier?.matched ?? 0 };
}
