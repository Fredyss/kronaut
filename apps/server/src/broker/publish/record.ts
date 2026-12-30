import { randomUUID } from 'node:crypto';
import { type ByKind, byKind, type ProviderError, type ProviderState } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { faultOf } from '../../base/broker/provider-fault.ts';
import { publicAddress, withoutSecrets } from '../../base/broker/secrets.ts';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import { flagAccount, flagApp } from '../../broker-steps/refresh/incidents.ts';
import { jsonb } from '../../steps/publish/chain.ts';
import type { Begun, PartRef } from './begin.ts';
import { coverBorn } from './cover/born.ts';
import { NOT_SENT_YET, partRow, swapInResend } from './write-ahead.ts';

type Db = Pick<NetworkDeps, 'db'>;

export interface Live {
  readonly remoteId: string;
  readonly url?: string;
  readonly anchor?: unknown;
}

// Keeps the network's working state where the run that asks for it writes: with the part, or with the re-send until
// that has started.
export async function saveState(
  deps: Db,
  begun: Begun,
  sendId: string | null,
  state: ProviderState,
): Promise<void> {
  const { part } = begun;
  const provider_state = jsonb(state);
  const saved = await inWorkspace(deps, part.workspaceId, (trx) => {
    if (sendId === null && begun.resends !== null) {
      return trx
        .updateTable('destination_resends')
        .set({ provider_state })
        .where('workspace_id', '=', part.workspaceId)
        .where('destination_id', '=', part.destinationId)
        .where('position', '=', part.position)
        .where('run_id', '=', part.runId)
        .executeTakeFirst();
    }
    const row = partRow(trx, part).set({ provider_state }).where('run_id', '=', part.runId);
    return (
      sendId === null
        ? row.where(NOT_SENT_YET)
        : row.where('state', '=', 'open').where('send_id', '=', sendId)
    ).executeTakeFirst();
  });
  if (saved.numUpdatedRows !== 1n) throw new Error('another run holds this part');
}

export function confirmed(live: Live) {
  const { anchor, remoteId, url } = live;
  return {
    state: 'confirmed',
    basis: null,
    refusal: null,
    remote_id: withoutSecrets(remoteId),
    remote_url: url === undefined ? null : publicAddress(url),
    anchor: anchor === undefined ? null : jsonb(withoutSecrets(anchor)),
    provider_state: sql<never>`'{}'::jsonb`,
    settled_at: sql<Date>`now()`,
  };
}

function ownRow(trx: TenantDb, part: PartRef, sendId: string | null) {
  const row = partRow(trx, part).where('run_id', '=', part.runId);
  return sendId === null
    ? row.where(NOT_SENT_YET)
    : row.where('state', '=', 'open').where('send_id', '=', sendId);
}

function changedOne(result: { readonly numUpdatedRows: bigint }): void {
  if (result.numUpdatedRows !== 1n) throw new Error('the record of this send has changed');
}

export async function saveLive(
  trx: TenantDb,
  begun: Begun,
  sendId: string | null,
  live: Live,
): Promise<void> {
  const { part } = begun;
  if (sendId === null && begun.resends !== null) {
    if (!(await swapInResend(trx, begun))) throw new Error('the re-send was withdrawn');
    const row = partRow(trx, part).where('send_id', '=', begun.resends);
    changedOne(await row.set(confirmed(live)).executeTakeFirst());
  } else {
    changedOne(await ownRow(trx, part, sendId).set(confirmed(live)).executeTakeFirst());
  }
  await coverBorn(trx, part, begun.content.postType);
}

type Verdict = 'refused' | 'doubt' | 'unknown';

// What the network's answer to a send that started says about it.
const VERDICT: ByKind<Verdict> = {
  permanent: () => 'refused',
  rate_limited: () => 'refused',
  transient: () => 'refused',
  app_config: () => 'doubt',
  auth_expired: () => 'doubt',
  auth_revoked: () => 'doubt',
  ambiguous: () => 'unknown',
  duplicate: () => 'unknown',
};

// Whatever isn't a clear refusal leaves the part open: it may be live. So does a clear one for a part that was sent more
// than once, and one that proves nothing about this send or an earlier one of the same schedule.
export async function saveRefusal(
  trx: TenantDb,
  { part, inDoubt }: Pick<Begun, 'part' | 'inDoubt'>,
  sendId: string,
  error: ProviderError,
): Promise<void> {
  const verdict = byKind(error, VERDICT);
  if (verdict === 'unknown') return;
  const own = ownRow(trx, part, sendId);
  const fault = faultOf(error);
  if (verdict === 'doubt') {
    changedOne(await own.set({ refusal: jsonb(fault) }).executeTakeFirst());
    return;
  }
  const settled_at = sql<Date>`now()`;
  const again = await own
    .where('resent', '=', true)
    .set({ refusal: jsonb(fault), send_id: randomUUID(), settled_at })
    .executeTakeFirst();
  if (again.numUpdatedRows === 1n) return;
  const settled =
    inDoubt || fault.unproven === true
      ? { refusal: jsonb({ ...fault, unproven: true }), settled_at }
      : { state: 'ready', basis: 'refused', refusal: jsonb(fault), settled_at };
  changedOne(await ownRow(trx, part, sendId).set(settled).executeTakeFirst());
}

export interface FlagTarget {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly providerAppId: string;
  readonly fence: { readonly id: string; readonly version: number };
  readonly attemptId: string;
}

export async function flagRefused(
  trx: TenantDb,
  target: FlagTarget,
  error: ProviderError,
): Promise<void> {
  const { workspaceId, attemptId: correlationId } = target;
  if (error.kind === 'app_config') {
    const { providerAppId } = target;
    const { code = error.kind } = faultOf(error);
    await flagApp(trx, { workspaceId, providerAppId, code, correlationId });
  } else if (error.kind === 'auth_expired' || error.kind === 'auth_revoked') {
    await flagAccount(trx, {
      workspaceId,
      socialAccountId: target.accountId,
      fence: target.fence,
      incident: error.kind,
      correlationId,
    });
  }
}
