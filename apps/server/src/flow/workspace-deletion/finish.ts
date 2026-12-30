import { randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { graceOver, lockToChange } from '../../base/workspaces/open.ts';
import { enqueueRevoke, LOST_ANSWER_SECONDS } from '../../infrastructure/jobs/jobs.ts';
import type { DeletionDeps } from './deletion.ts';

const SYSTEM: Actor = { kind: 'system' };
// The 8 tries of revoke_credential fit in it.
const REVOKE_HOURS = 2;
const AUDIT_BATCH = 10_000;

// One page at a time, inside a transaction that holds the workspace row: a pause or a restore stops the next page.
export interface WorkspaceFiles {
  removePage(trx: TenantDb, workspaceId: string, after: string): Promise<string | null>;
}

export interface FinishDeps extends DeletionDeps {
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly files: readonly WorkspaceFiles[];
}

export type FinishOutcome = 'deleted' | 'revoking' | 'not_due';

// The database refuses an early delete itself, but a file or a token can't be brought back.
async function lockDue(trx: TenantDb, workspaceId: string): Promise<boolean> {
  if ((await lockToChange(trx, workspaceId)) === undefined) return false;
  const { due } = await trx
    .selectFrom('workspaces')
    .select(sql<boolean>`${graceOver()} and not instance_paused()`.as('due'))
    .where('id', '=', workspaceId)
    .executeTakeFirstOrThrow();
  return due;
}

// Queued right before its channel ends, so a lost answer can't leave the network's grant in place. The wait is longer
// than the broker may take. The job does nothing for a channel that is still connected; the next run queues it again.
async function nextChannel(
  { db, providers }: FinishDeps,
  workspaceId: string,
  after: string | null,
): Promise<string | null | 'not_due'> {
  return await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await lockDue(trx, workspaceId))) return 'not_due';
    const channel = await trx
      .selectFrom('social_accounts')
      .select(['id', 'provider'])
      .where('workspace_id', '=', workspaceId)
      .where('status', '<>', 'disconnected')
      .$if(after !== null, (query) => query.where('id', '>', after))
      .orderBy('id')
      .limit(1)
      .executeTakeFirst();
    if (channel === undefined) return null;
    const { id: accountId, provider } = channel;
    if (providers.get(provider)?.runtime.revoke !== undefined) {
      await enqueueRevoke(trx, { workspaceId, accountId }, LOST_ANSWER_SECONDS);
    }
    return accountId;
  });
}

async function endChannels(deps: FinishDeps, workspaceId: string): Promise<boolean> {
  const correlationId = randomUUID();
  let accountId = await nextChannel(deps, workspaceId, null);
  while (accountId !== null) {
    if (accountId === 'not_due') return false;
    const channel = { workspaceId, accountId, correlationId };
    const { result } = await askBroker(deps.broker, 'channel.end', channel);
    if (result === 'not_due') return false;
    accountId = await nextChannel(deps, workspaceId, accountId);
  }
  return true;
}

async function stillRevoking(trx: TenantDb, workspaceId: string): Promise<boolean> {
  const recent = await trx
    .selectFrom('social_accounts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where(
      'status_changed_at',
      '>',
      sql<Date>`clock_timestamp() - make_interval(hours => ${REVOKE_HOURS})`,
    )
    .limit(1)
    .executeTakeFirst();
  return recent !== undefined;
}

async function removeFiles(deps: FinishDeps, workspaceId: string): Promise<boolean> {
  for (const store of deps.files) {
    let after: string | null = '';
    while (after !== null) {
      const from: string = after;
      const page: { next: string | null } | null = await deps.db.withTenant(
        workspaceId,
        SYSTEM,
        async (trx) =>
          (await lockDue(trx, workspaceId))
            ? { next: await store.removePage(trx, workspaceId, from) }
            : null,
      );
      if (page === null) return false;
      after = page.next;
    }
  }
  return true;
}

async function purgeAudit({ db }: FinishDeps, workspaceId: string): Promise<void> {
  for (;;) {
    const purged = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const { rows } = await sql<{ n: string }>`
        select purge_workspace_audit(${workspaceId}::uuid, ${AUDIT_BATCH}) as n`.execute(trx);
      return Number(rows[0]?.n ?? 0);
    });
    if (purged < AUDIT_BATCH) return;
  }
}

// Deleting takes the memberships after the workspace row, and an undo comes the other way.
async function holdMembers(trx: TenantDb, workspaceId: string): Promise<void> {
  await trx
    .selectFrom('memberships')
    .select('user_id')
    .where('workspace_id', '=', workspaceId)
    .orderBy('user_id')
    .forUpdate()
    .execute();
}

// Every step can run again: a run that died starts at the first one and finds less to do.
export async function finish(deps: FinishDeps, workspaceId: string): Promise<FinishOutcome> {
  const { db, log } = deps;
  if (!(await endChannels(deps, workspaceId))) return 'not_due';
  const ready = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await lockDue(trx, workspaceId))) return 'not_due';
    return (await stillRevoking(trx, workspaceId)) ? 'revoking' : 'ready';
  });
  if (ready !== 'ready') return ready;
  if (!(await removeFiles(deps, workspaceId))) return 'not_due';
  await purgeAudit(deps, workspaceId);
  await log.logged((record) =>
    db.withTenant(workspaceId, SYSTEM, async (trx) => {
      await holdMembers(trx, workspaceId);
      await sql`select delete_workspace(${workspaceId}::uuid)`.execute(trx);
      await record({ kind: 'workspace.deleted', workspaceId });
    }),
  );
  return 'deleted';
}
