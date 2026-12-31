import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { clearLabelsAndLinks, deleteNumbers, UNKNOWN_KIND } from '../../access/channels/copies.ts';
import { outdateExports } from '../../infrastructure/exports/outdate.ts';

const TRIES = 3;
const DEADLOCK = '40P01';

export interface ChannelRef {
  readonly workspaceId: string;
  readonly accountId: string;
}

function disconnectedFor(reason: string) {
  return { status: 'disconnected', status_reason: reason, status_changed_at: sql<Date>`now()` };
}

export async function markDisconnected(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
  reason: string,
): Promise<void> {
  await trx
    .updateTable('social_accounts')
    .set(disconnectedFor(reason))
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .execute();
}

// With a reason it also disconnects the channel. One update for both: a second one in the same transaction would check
// the foreign keys again and could wait for whoever deletes the channel's saved text, who waits for the channel.
export async function wipeProfile(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
  disconnectReason?: string,
): Promise<void> {
  await trx
    .updateTable('social_accounts')
    .set({
      handle: null,
      display_name: '',
      profile_url: null,
      provider_subject_id: null,
      account_kind: UNKNOWN_KIND,
      ...(disconnectReason === undefined ? {} : disconnectedFor(disconnectReason)),
    })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .execute();
  await outdateExports(trx, workspaceId);
}

// All of it in the caller's transaction, so a channel that is connected again finds nothing that was there before. What
// another transaction is just adding is not seen; the daily run removes it (ADR-0132, known limits).
export async function wipeEverything(
  trx: TenantDb,
  channel: ChannelRef,
  disconnectReason?: string,
): Promise<void> {
  await clearLabelsAndLinks(trx, channel);
  await deleteNumbers(trx, channel);
  await wipeProfile(trx, channel, disconnectReason);
}

export async function deleteCredentials(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
): Promise<number> {
  const { numDeletedRows } = await trx
    .deleteFrom('account_credentials')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .executeTakeFirstOrThrow();
  return Number(numDeletedRows);
}

function isDeadlock(err: unknown): boolean {
  return err instanceof Error && 'code' in err && err.code === DEADLOCK;
}

// The wipe locks many posts at once, and a person who saves one locks the same rows in the order of the request.
export async function retryDeadlock<T>(run: () => Promise<T>): Promise<T> {
  for (let tries = 1; ; tries++) {
    try {
      return await run();
    } catch (err) {
      if (tries >= TRIES || !isDeadlock(err)) throw err;
    }
  }
}
