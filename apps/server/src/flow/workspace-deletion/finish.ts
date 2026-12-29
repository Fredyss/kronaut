import { randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { auditChannel } from '../../access/channels/audit/system-audit.ts';
import { endChannel } from '../../access/channels/disconnect.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { GRACE_DAYS, lockToChange } from '../../base/workspaces/open.ts';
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
  readonly providers: ProviderRegistry;
  readonly files: readonly WorkspaceFiles[];
}

export type FinishOutcome = 'deleted' | 'revoking' | 'not_due';

// The database refuses an early delete itself, but a file or a token can't be brought back.
async function lockDue(trx: TenantDb, workspaceId: string): Promise<boolean> {
  if ((await lockToChange(trx, workspaceId)) === undefined) return false;
  const { due } = await trx
    .selectFrom('workspaces')
    .select(
      sql<boolean>`coalesce(clock_timestamp() >= deletion_requested_at
        + make_interval(hours => ${GRACE_DAYS * 24}), false) and not instance_paused()`.as('due'),
    )
    .where('id', '=', workspaceId)
    .executeTakeFirstOrThrow();
  return due;
}

async function endChannels(deps: FinishDeps, trx: TenantDb, workspaceId: string): Promise<void> {
  const connected = await trx
    .selectFrom('social_accounts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('status', '<>', 'disconnected')
    .orderBy('id')
    .execute();
  const correlationId = randomUUID();
  for (const { id: accountId } of connected) {
    const target = { workspaceId, accountId, reason: 'workspace_deleted' };
    if (!(await endChannel(trx, deps.providers, target))) continue;
    const action = 'channel.disconnected';
    await auditChannel(trx, { workspaceId, accountId, action, correlationId });
  }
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

// Every step can run again: a run that died starts at the first one and finds less to do.
export async function finish(deps: FinishDeps, workspaceId: string): Promise<FinishOutcome> {
  const { db, log } = deps;
  const ready = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (!(await lockDue(trx, workspaceId))) return 'not_due';
    await endChannels(deps, trx, workspaceId);
    return (await stillRevoking(trx, workspaceId)) ? 'revoking' : 'ready';
  });
  if (ready !== 'ready') return ready;
  if (!(await removeFiles(deps, workspaceId))) return 'not_due';
  await purgeAudit(deps, workspaceId);
  await log.logged((record) =>
    db.withTenant(workspaceId, SYSTEM, async (trx) => {
      await sql`select delete_workspace(${workspaceId}::uuid)`.execute(trx);
      await record({ kind: 'workspace.deleted', workspaceId });
    }),
  );
  return 'deleted';
}
