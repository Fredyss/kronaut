import type { MediaRef } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { isOpen } from '../../base/workspaces/open.ts';
import type { SendKey } from '../../records/sends/read.ts';

export type FenceRefusal = 'canceled' | 'fenced' | 'lease_lost' | 'paused';

function lockDestinationRow(trx: TenantDb, key: SendKey) {
  return trx
    .selectFrom('post_destinations')
    .select([
      'post_id',
      'state',
      'claimed_attempt_id',
      'cancel_requested_at',
      'social_account_id',
      'provider',
      'publish_type',
      'frozen_post_version',
      'frozen_at',
      'content_hash',
      'resend_send_id',
      sql<boolean>`coalesce(lease_until > now(), false)`.as('leased'),
      sql<boolean>`exists (select from instance_state where publishing_paused)`.as('paused'),
    ])
    .where('workspace_id', '=', key.workspaceId)
    .where('id', '=', key.destinationId)
    .forNoKeyUpdate()
    .executeTakeFirst();
}

export type LockedDestination = NonNullable<Awaited<ReturnType<typeof lockDestinationRow>>>;

// The order is the app's: the post, the destination, then its parts.
export async function lockDestination(
  trx: TenantDb,
  key: SendKey,
): Promise<LockedDestination | undefined> {
  const head = await trx
    .selectFrom('post_destinations')
    .select('post_id')
    .where('workspace_id', '=', key.workspaceId)
    .where('id', '=', key.destinationId)
    .executeTakeFirst();
  if (head === undefined) return undefined;
  await trx
    .selectFrom('posts')
    .select('id')
    .where('workspace_id', '=', key.workspaceId)
    .where('id', '=', head.post_id)
    .forNoKeyUpdate()
    .execute();
  return await lockDestinationRow(trx, key);
}

// A closed workspace stops its posts without a member's cancel (ADR-0107).
export async function fenceRefusal(
  trx: TenantDb,
  { workspaceId, attemptId }: { readonly workspaceId: string; readonly attemptId: string },
  dest: LockedDestination | undefined,
): Promise<FenceRefusal | null> {
  if (dest?.state !== 'publishing' || dest.claimed_attempt_id !== attemptId) return 'fenced';
  if (dest.cancel_requested_at !== null || !(await isOpen(trx, workspaceId))) return 'canceled';
  if (!dest.leased) return 'lease_lost';
  return dest.paused ? 'paused' : null;
}

export function lockParts(trx: TenantDb, key: SendKey) {
  return trx
    .selectFrom('destination_sends')
    .select([
      'position',
      'role',
      'social_account_id',
      'provider',
      'publish_type',
      'settings',
      sql<readonly MediaRef[] | null>`media`.as('media'),
      'content_hash',
      'frozen_at',
      'rendered_text',
      'provider_state',
      'state',
      'basis',
      'refusal',
      'resent',
      'run_id',
      'send_id',
      'attempt_id',
      'remote_id',
      'anchor',
    ])
    .where('workspace_id', '=', key.workspaceId)
    .where('destination_id', '=', key.destinationId)
    .orderBy('position')
    .forUpdate()
    .execute();
}

export type LockedPart = Awaited<ReturnType<typeof lockParts>>[number];

export type ChannelState = 'active' | 'channel' | 'app';

export async function channelState(
  trx: TenantDb,
  workspaceId: string,
  accountId: string,
): Promise<ChannelState> {
  const row = await trx
    .selectFrom('social_accounts as a')
    .innerJoin('provider_apps as p', 'p.id', 'a.provider_app_id')
    .select(['a.status', 'a.provider', 'p.status as app_status', 'p.provider as app_provider'])
    .where('a.workspace_id', '=', workspaceId)
    .where('a.id', '=', accountId)
    .executeTakeFirst();
  if (row?.status !== 'active') return 'channel';
  return row.app_status === 'active' && row.app_provider === row.provider ? 'active' : 'app';
}
