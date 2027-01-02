import type { Actor, TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import { OwnerLost, ownerActing } from '../../../flow/posts/owner/owner.ts';
import { refuseImport } from './import-failure.ts';

export async function requireRequester(
  trx: TenantDb,
  workspaceId: string,
  actor: Actor,
): Promise<void> {
  const requester = {
    owner_user_id: actor.kind === 'user' ? actor.id : null,
    owner_grant_id: actor.kind === 'grant' ? actor.id : null,
  };
  try {
    const acting = await ownerActing(trx, workspaceId, requester, Temporal.Now.instant());
    acting.authorize('media:write', { workspaceId });
  } catch (error) {
    if (error instanceof OwnerLost) throw refuseImport('stalled');
    throw error;
  }
}
