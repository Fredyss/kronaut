import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { type Bound, bindGrantIn, bindUserIn } from '../../base/http/caller/principal.ts';

export interface Scheduler {
  readonly userId: string | null;
  readonly grantId: string | null;
}

export async function schedulerPrincipal(
  trx: TenantDb,
  workspaceId: string,
  scheduler: Scheduler,
  now: Temporal.Instant,
): Promise<Bound<Principal> | null> {
  if (scheduler.userId !== null) {
    return await bindUserIn(trx, workspaceId, scheduler.userId, now);
  }
  if (scheduler.grantId === null) return null;
  const grant = await trx
    .selectFrom('access_grants')
    .select(['scopes', 'sponsor_user_id'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', scheduler.grantId)
    .where('revoked_at', 'is', null)
    .where((eb) => eb.or([eb('expires_at', 'is', null), eb('expires_at', '>', sql<Date>`now()`)]))
    .executeTakeFirst();
  if (grant === undefined) return null;
  return await bindGrantIn(trx, {
    workspaceId,
    grantId: scheduler.grantId,
    scopes: grant.scopes,
    sponsorUserId: grant.sponsor_user_id,
  });
}
