import { CONTENT_HASH_V } from '@kronaut/compose';
import type { DB, TenantDb } from '@kronaut/db';
import type { UpdateObject } from 'kysely';
import { countedConsent } from '../consent/counted.ts';
import type { ApprovedSlot } from './slot.ts';

export const APPROVAL_UNBOUND: UpdateObject<DB, 'post_destinations'> = {
  approval_request_id: null,
  approval_schedule_bound: null,
  approved_scheduled_local: null,
  approved_scheduled_tz: null,
  approved_tolerance_min: null,
  standing_approval_id: null,
};

export interface Binding {
  readonly requestId: string;
  readonly contentHash: Buffer;
  readonly slot: ApprovedSlot | null;
}

export interface BindingTarget {
  readonly id: string;
  readonly kept: string | null;
  readonly needsConsent: boolean;
}

export interface BindingQuery {
  readonly workspaceId: string;
  readonly postId: string;
  readonly targets: readonly BindingTarget[];
}

// A later request that was rejected, withdrawn or voided overrules an older approval of the same content.
async function newestApproved(trx: TenantDb, workspaceId: string, postId: string) {
  const newest = await trx
    .selectFrom('approval_requests')
    .select(['id', 'state'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'desc')
    .limit(1)
    .executeTakeFirst();
  return newest?.state === 'approved' ? newest.id : null;
}

function approvedRows(trx: TenantDb, workspaceId: string, wanted: ReadonlyMap<string, string>) {
  return trx
    .selectFrom('approval_request_destinations as ard')
    .innerJoin('approval_requests as r', (join) =>
      join.onRef('r.workspace_id', '=', 'ard.workspace_id').onRef('r.id', '=', 'ard.request_id'),
    )
    .select([
      'ard.request_id',
      'ard.destination_id',
      'ard.content_hash',
      'ard.shown_local',
      'ard.shown_tz',
      'ard.tolerance_min',
    ])
    .where('ard.workspace_id', '=', workspaceId)
    .where('r.state', '=', 'approved')
    .where('ard.destination_id', 'in', [...wanted.keys()])
    .where('ard.request_id', 'in', [...new Set(wanted.values())])
    .execute();
}

type ApprovedRow = Awaited<ReturnType<typeof approvedRows>>[number];

function bindingOf(row: ApprovedRow): Binding {
  return {
    requestId: row.request_id,
    contentHash: row.content_hash,
    slot:
      row.shown_local === null || row.shown_tz === null || row.tolerance_min === null
        ? null
        : { shownLocal: row.shown_local, shownTz: row.shown_tz, toleranceMin: row.tolerance_min },
  };
}

// A consent provider never binds to an approval whose consent no longer counts (ADR-0087).
async function consentCounts(trx: TenantDb, input: BindingQuery, row: ApprovedRow) {
  const target = input.targets.find((t) => t.id === row.destination_id);
  if (target?.needsConsent !== true) return true;
  const counted = await countedConsent(trx, {
    workspaceId: input.workspaceId,
    destinationId: row.destination_id,
    requestId: row.request_id,
    contentHash: row.content_hash,
    contentHashV: CONTENT_HASH_V,
  });
  return counted !== undefined;
}

export async function loadBindings(
  trx: TenantDb,
  input: BindingQuery,
): Promise<Map<string, Binding>> {
  const newest = await newestApproved(trx, input.workspaceId, input.postId);
  const wanted = new Map(
    input.targets.flatMap((t) => {
      const requestId = t.kept ?? newest;
      return requestId === null ? [] : [[t.id, requestId] as const];
    }),
  );
  if (wanted.size === 0) return new Map();
  const rows = await approvedRows(trx, input.workspaceId, wanted);
  const bindings = new Map<string, Binding>();
  for (const row of rows) {
    if (wanted.get(row.destination_id) !== row.request_id) continue;
    if (await consentCounts(trx, input, row)) bindings.set(row.destination_id, bindingOf(row));
  }
  return bindings;
}
