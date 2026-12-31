import { randomBytes, randomUUID } from 'node:crypto';
import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { READ_LEASE_SECONDS } from '../../base/broker/audience-actions.ts';
import { isOpen } from '../../base/workspaces/open.ts';
import { readSince } from '../../records/audience/schedule.ts';

const KEY_BYTES = 32;

export interface Target {
  readonly workspaceId: string;
  readonly destinationId: string;
}

export interface LivePost extends Target {
  readonly postId: string;
  readonly accountId: string;
  readonly remoteId: string;
  readonly publishedAt: Temporal.Instant;
}

export interface Lease {
  readonly id: string;
  readonly recordKey: Buffer;
  readonly failures: number;
}

// The id comes from the broker's own record of the send, not from what the app wrote on the destination.
export async function livePost(
  trx: TenantDb,
  target: Target,
  now: Temporal.Instant,
): Promise<LivePost | null> {
  const { workspaceId, destinationId } = target;
  if (!(await isOpen(trx, workspaceId))) return null;
  const row = await trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .innerJoin('destination_sends as s', (join) =>
      join.onRef('s.workspace_id', '=', 'd.workspace_id').onRef('s.destination_id', '=', 'd.id'),
    )
    .select(['d.post_id', 's.social_account_id', 's.remote_id', 'd.published_at'])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.id', '=', destinationId)
    .where('d.published_at', '>', toDate(readSince(now)))
    .where('p.deleted_at', 'is', null)
    .where('s.position', '=', 0)
    .where('s.state', '=', 'confirmed')
    .executeTakeFirst();
  if (row === undefined || row.remote_id === null || row.published_at === null) return null;
  return {
    ...target,
    postId: row.post_id,
    accountId: row.social_account_id,
    remoteId: row.remote_id,
    publishedAt: Temporal.Instant.fromEpochMilliseconds(row.published_at.getTime()),
  };
}

// A reconnect locks the channel too. So this read either finds the new credential, or its lease is there to be ended.
export async function holdChannel(
  trx: TenantDb,
  { workspaceId, accountId }: LivePost,
): Promise<void> {
  await trx
    .selectFrom('social_accounts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .forShare()
    .execute();
}

export async function takeLease(
  trx: TenantDb,
  { workspaceId, destinationId }: Target,
  now: Temporal.Instant,
): Promise<Lease | null> {
  await trx
    .insertInto('audience_reads')
    .values({
      workspace_id: workspaceId,
      destination_id: destinationId,
      record_key: randomBytes(KEY_BYTES),
    })
    .onConflict((oc) => oc.doNothing())
    .execute();
  const id = randomUUID();
  const row = await trx
    .updateTable('audience_reads')
    .set({ lease_id: id, lease_until: toDate(now.add({ seconds: READ_LEASE_SECONDS })) })
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .where((eb) => eb.or([eb('lease_until', 'is', null), eb('lease_until', '<=', toDate(now))]))
    .returning(['record_key', 'failures'])
    .executeTakeFirst();
  return row === undefined ? null : { id, recordKey: row.record_key, failures: row.failures };
}

// Locks the post, then the channel, then the read. A read whose post was deleted, whose channel was disconnected or
// whose lease ran out has nothing to store any more.
export async function stillWanted(
  trx: TenantDb,
  post: LivePost,
  lease: Lease,
  now: Temporal.Instant,
): Promise<boolean> {
  const { workspaceId, destinationId, postId, accountId } = post;
  const kept = await trx
    .selectFrom('posts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', postId)
    .where('deleted_at', 'is', null)
    .forShare()
    .executeTakeFirst();
  const channel = await trx
    .selectFrom('social_accounts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .where('status', '=', 'active')
    .forShare()
    .executeTakeFirst();
  const held = await trx
    .selectFrom('audience_reads')
    .select('destination_id')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .where('lease_id', '=', lease.id)
    .where('lease_until', '>', toDate(now))
    .forUpdate()
    .executeTakeFirst();
  return kept !== undefined && channel !== undefined && held !== undefined;
}

// Until the first restore or pause, the row may be missing.
export async function instanceState(trx: TenantDb) {
  const state = await trx
    .selectFrom('instance_state')
    .select(['publishing_paused as paused', 'restore_epoch as epoch'])
    .executeTakeFirst();
  return state ?? { paused: false, epoch: 0 };
}

export interface Settled {
  readonly outcome: 'complete' | 'partial' | 'failed' | 'rate_limited' | 'reconnect' | 'post_gone';
  readonly nextReadAt: Temporal.Instant | null;
  readonly failures: number;
  readonly completeAt?: Temporal.Instant;
  readonly more?: boolean;
}

// Returns false when the lease is no longer this read's.
export async function settle(
  trx: TenantDb,
  { workspaceId, destinationId }: Target,
  lease: Lease,
  settled: Settled,
): Promise<boolean> {
  const { outcome, nextReadAt, failures, completeAt, more } = settled;
  const { numUpdatedRows } = await trx
    .updateTable('audience_reads')
    .set({
      lease_id: null,
      lease_until: null,
      last_outcome: outcome,
      next_read_at: nextReadAt === null ? null : toDate(nextReadAt),
      failures: Math.min(failures, 1000),
      ...(completeAt === undefined ? {} : { last_complete_at: toDate(completeAt) }),
      ...(more === undefined ? {} : { more_on_network: sql<boolean>`${more}` }),
    })
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .where('lease_id', '=', lease.id)
    .executeTakeFirstOrThrow();
  return numUpdatedRows === 1n;
}
