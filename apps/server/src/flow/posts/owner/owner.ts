import { type Action, authorize, type Decision, type Principal } from '@kronaut/core';
import { type Actor, actorSetting, type TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { HttpError } from '../../../base/http/errors.ts';
import type { ResourceFor } from '../../../base/http/read-scope.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { schedulerPrincipal } from '../../../steps/publish/principal.ts';

export class OwnerLost extends Error {
  constructor() {
    super('the owner may no longer schedule or submit');
    this.name = 'OwnerLost';
  }
}

export interface Owned {
  readonly owner_user_id: string | null;
  readonly owner_grant_id: string | null;
}

export interface OwnerActing
  extends Pick<RequestContext, 'principal' | 'accessScope' | 'now' | 'authorize'> {
  readonly actor: Actor;
  readonly principal: Principal;
  readonly decide: <A extends Action>(
    action: A,
    resource: ResourceFor<A>,
    approval: 'exempt' | 'approved' | 'missing',
  ) => Decision;
}

export function ownerColumns(principal: Principal | null) {
  if (principal?.kind === 'user') return { owner_user_id: principal.userId };
  if (principal?.kind === 'grant') return { owner_grant_id: principal.grantId };
  throw new HttpError('internal', 'No user or API key is bound to this request.');
}

function ownerActor(row: Owned): Actor {
  if (row.owner_user_id !== null) return { kind: 'user', id: row.owner_user_id };
  if (row.owner_grant_id !== null) return { kind: 'grant', id: row.owner_grant_id };
  throw new Error('an owned row has exactly one owner');
}

// What a paused key or agent set up waits with it, instead of ending as if its owner were gone (ADR-0111).
export function ownerWaits(table: 'e' | 'post_series') {
  return sql<boolean>`exists (
    select 1 from access_grants g
     where g.workspace_id = ${sql.ref(`${table}.workspace_id`)}
       and g.id = ${sql.ref(`${table}.owner_grant_id`)}
       and g.paused_at is not null and not access_grant_ended(g.workspace_id, g.id))`;
}

export async function ownerActing(
  trx: TenantDb,
  workspaceId: string,
  row: Owned,
  now: Temporal.Instant,
): Promise<OwnerActing> {
  const scheduler = { userId: row.owner_user_id, grantId: row.owner_grant_id };
  const bound = await schedulerPrincipal(trx, workspaceId, scheduler, now);
  if (bound === null) throw new OwnerLost();
  const { principal, accessScope } = bound;
  const scope = accessScope === undefined ? {} : { accessScope };
  const decide: OwnerActing['decide'] = (action, resource, approval) => {
    const decision = authorize(principal, action, resource, { ...scope, approval, now });
    if (decision.kind === 'deny') throw new OwnerLost();
    return decision;
  };
  return {
    actor: ownerActor(row),
    principal,
    accessScope,
    now,
    decide,
    authorize(action, resource, inputs = {}) {
      const decision = authorize(principal, action, resource, { ...scope, ...inputs, now });
      if (decision.kind === 'deny') throw new OwnerLost();
      if (decision.kind === 'require_approval') {
        throw new HttpError('approval_required', 'This action needs an approved request first.');
      }
      return decision;
    },
  };
}

// The triggers read app.actor: scheduled_by (re-checked at claim), the requester of an approval
// request and agent provenance all have to name the owner, exactly as if they had acted themselves.
export async function actAs(trx: TenantDb, actor: Actor): Promise<void> {
  await sql`select set_config('app.actor', ${actorSetting(actor)}, true)`.execute(trx);
}
