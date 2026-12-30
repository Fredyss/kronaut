import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

export const ACCESS_REVIEWED = 'user.access_reviewed';
const CALLS_FOR_REVIEW = [
  'user.password_changed',
  'user.password_reset',
  'user.second_factor_added',
  'user.second_factor_replaced',
  'user.second_factor_removed',
  'cli.second_factor_cleared',
] as const;

// Access a thief had already begun can arrive this long after the change that locked them out.
const LATE_MS = 2 * 60 * 1000;

export interface SponsoredGrant {
  readonly workspace_id: string;
  readonly workspace_name: string;
  readonly can_revoke: boolean;
  readonly id: string;
  readonly kind: 'api_key' | 'oauth';
  readonly name: string;
  readonly client_host: string | null;
  readonly redirect_origin: string | null;
  readonly created_at: Date;
}

export async function sponsoredGrants(trx: TenantDb, userId: string): Promise<SponsoredGrant[]> {
  const result = await sql<SponsoredGrant>`
    select * from auth_sponsored_grants(${userId})`.execute(trx);
  return result.rows;
}

function newest(trx: TenantDb, userId: string, kinds: readonly string[]) {
  return trx
    .selectFrom('security_events')
    .select('id')
    .where('user_id', '=', userId)
    .where('kind', 'in', [...kinds])
    .where(sql<boolean>`detail->>'first' is distinct from 'true'`)
    .where(sql<boolean>`detail->>'further' is distinct from 'true'`)
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
}

function writtenAt(uuidv7: string): number {
  return Number.parseInt(uuidv7.replace('-', '').slice(0, 12), 16);
}

// The database writes the ids, so they compare on one clock. A grant's created_at is when its transaction began,
// which can be before a confirmation that the grant then waited for. Ids from one millisecond are in random order, so a
// tie asks again.
export async function accessReviewDue(trx: TenantDb, userId: string): Promise<boolean> {
  const event = await newest(trx, userId, CALLS_FOR_REVIEW);
  if (event === undefined) return false;
  const changed = writtenAt(event.id);
  const until = changed + LATE_MS;
  const reviewed = await newest(trx, userId, [ACCESS_REVIEWED]);
  const reviewedAt = reviewed === undefined ? 0 : writtenAt(reviewed.id);
  const since = reviewedAt > changed ? reviewedAt : 0;
  if (since > until) return false;
  const grants = await sponsoredGrants(trx, userId);
  return grants.some(
    (grant) => grant.created_at.getTime() <= until && writtenAt(grant.id) >= since,
  );
}
