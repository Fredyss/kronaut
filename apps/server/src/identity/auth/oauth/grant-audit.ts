import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { enqueueConnectionEnded } from '../../../infrastructure/jobs/jobs.ts';

export type OAuthActor =
  | { readonly kind: 'user'; readonly id: string }
  | { readonly kind: 'grant'; readonly id: string; readonly sponsorUserId: string }
  | { readonly kind: 'system' };

export interface GrantEvent {
  readonly workspaceId: string;
  readonly grantId: string;
  readonly actor: OAuthActor;
  readonly requestId: string;
  readonly surface?: 'api' | 'worker';
}

export type RevokeReason =
  | 'code_reused'
  | 'refresh_reused'
  | 'replaced'
  | 'client_revoked'
  | 'family_expired';

function actorColumns(actor: OAuthActor) {
  if (actor.kind === 'system') return { actor_kind: 'system', actor_id: null };
  if (actor.kind === 'user') return { actor_kind: 'user', actor_id: actor.id };
  return {
    actor_kind: 'grant',
    actor_id: actor.id,
    grant_kind: 'oauth',
    sponsor_user_id: actor.sponsorUserId,
  };
}

// Ids, scopes and reasons only: never a token, a code or a PKCE verifier (ADR-0088).
export async function auditGrant(
  trx: TenantDb,
  event: GrantEvent,
  action: 'grant.created' | 'grant.revoked',
  args: Readonly<Record<string, unknown>>,
): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: event.workspaceId,
      ...actorColumns(event.actor),
      surface: event.surface ?? 'api',
      action,
      resource_kind: 'grant',
      resource_id: event.grantId,
      outcome: 'ok',
      args_summary: JSON.stringify({ kind: 'oauth', ...args }),
      correlation_id: randomUUID(),
      request_id: event.requestId,
    })
    .execute();
}

// Every reason here ends the connection without a person disconnecting it, so revoked_by stays empty; the audit
// event names the actor. The sweep reads revoked_by to tell the two apart.
export async function revokeOAuthGrant(
  trx: TenantDb,
  event: GrantEvent,
  reason: RevokeReason,
): Promise<boolean> {
  const revoked = await trx
    .updateTable('access_grants')
    .set({
      revoked_at: sql`now()`,
      revoked_by: null,
      updated_at: sql`now()`,
    })
    .where('workspace_id', '=', event.workspaceId)
    .where('id', '=', event.grantId)
    .where('kind', '=', 'oauth')
    .where('revoked_at', 'is', null)
    .returning('id')
    .executeTakeFirst();
  if (revoked === undefined) return false;
  await trx
    .updateTable('grant_tokens')
    .set({ revoked_at: sql`now()` })
    .where('workspace_id', '=', event.workspaceId)
    .where('grant_id', '=', event.grantId)
    .where('revoked_at', 'is', null)
    .execute();
  await auditGrant(trx, event, 'grant.revoked', { reason });
  // The connection ends here whatever its posts do; their standing cover is taken afterwards and retried (ADR-0101).
  const { workspaceId, grantId } = event;
  await enqueueConnectionEnded(trx, { workspaceId, grantId, endedBy: null });
  return true;
}
