import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { HttpError } from '../../base/http/errors.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { enqueueRevoke } from '../../infrastructure/jobs/jobs.ts';

interface Disconnect {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly userId: string;
  readonly requestId: string;
}

async function revokeLater(trx: TenantDb, workspaceId: string, accountId: string) {
  const credentials = await trx
    .selectFrom('account_credentials')
    .select(['id', 'version'])
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .execute();
  for (const { id, version } of credentials) {
    await enqueueRevoke(trx, { workspaceId, id, version });
  }
}

export interface DisconnectTarget {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly reason: string;
}

export async function markDisconnected(trx: TenantDb, target: DisconnectTarget): Promise<void> {
  await trx
    .updateTable('social_accounts')
    .set({
      status: 'disconnected',
      status_reason: target.reason,
      status_changed_at: sql<Date>`now()`,
    })
    .where('workspace_id', '=', target.workspaceId)
    .where('id', '=', target.accountId)
    .execute();
}

export async function wipeProfile(
  trx: TenantDb,
  target: Pick<DisconnectTarget, 'workspaceId' | 'accountId'>,
): Promise<void> {
  await trx
    .updateTable('social_accounts')
    .set({ handle: null, display_name: '', profile_url: null, provider_subject_id: null })
    .where('workspace_id', '=', target.workspaceId)
    .where('id', '=', target.accountId)
    .execute();
}

export interface SystemAudit {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly action: string;
  readonly correlationId: string;
  readonly reason?: string;
}

export async function auditSystem(trx: TenantDb, event: SystemAudit): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: event.workspaceId,
      actor_kind: 'system',
      surface: 'worker',
      action: event.action,
      resource_kind: 'social_account',
      resource_id: event.accountId,
      social_account_ids: [event.accountId],
      outcome: 'ok',
      ...(event.reason === undefined
        ? {}
        : { args_summary: JSON.stringify({ reason: event.reason }) }),
      correlation_id: event.correlationId,
    })
    .execute();
}

export async function deleteCredentials(
  trx: TenantDb,
  target: Pick<DisconnectTarget, 'workspaceId' | 'accountId'>,
): Promise<number> {
  const { numDeletedRows } = await trx
    .deleteFrom('account_credentials')
    .where('workspace_id', '=', target.workspaceId)
    .where('social_account_id', '=', target.accountId)
    .executeTakeFirstOrThrow();
  return Number(numDeletedRows);
}

export async function disconnect(
  trx: TenantDb,
  providers: ProviderRegistry,
  input: Disconnect,
): Promise<void> {
  const { workspaceId, accountId } = input;
  const account = await trx
    .selectFrom('social_accounts')
    .select(['status', 'provider'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .forUpdate()
    .executeTakeFirst();
  if (account === undefined) throw new HttpError('not_found', 'Not found.');
  if (account.status === 'disconnected') return;
  await markDisconnected(trx, { workspaceId, accountId, reason: 'user' });
  if (providers.get(account.provider)?.runtime.revoke !== undefined) {
    await revokeLater(trx, workspaceId, accountId);
  }
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      actor_kind: 'user',
      actor_id: input.userId,
      surface: 'ui',
      action: 'channel.disconnected',
      resource_kind: 'social_account',
      resource_id: accountId,
      social_account_ids: [accountId],
      outcome: 'ok',
      correlation_id: randomUUID(),
      request_id: input.requestId,
    })
    .execute();
}
