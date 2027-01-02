import type { Keyring } from '@kronaut/credentials';
import type { Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { auditChannel } from '../../access/channels/audit/system-audit.ts';
import { DATA_DELETED, DATA_DELETION_REQUESTED } from '../../access/channels/retention-rules.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import { takesMetaCallbacks } from '../../base/providers/meta-callbacks.ts';
import { flagAccount } from '../../broker-steps/refresh/incidents.ts';
import { deleteCredentials, retryDeadlock, wipeEverything } from '../../broker-steps/wipe/wipe.ts';

const DEAUTHORIZED = 'channel.deauthorized';
const BY_ACCOUNT_ID: ReadonlySet<string> = new Set(['instagram', 'threads']);

export interface MetaDeps {
  readonly db: Database;
  readonly keyring: Keyring;
  readonly publicBaseUrl: string;
}

type Input = BrokerInput<'meta.apply'>;

interface Step {
  readonly trx: TenantDb;
  readonly request: Pick<Input, 'workspaceId' | 'requestId'>;
  readonly operator?: boolean;
  readonly account: Awaited<ReturnType<typeof matching>>[number];
}

// Not FOR UPDATE: a draft being saved holds its destinations and needs a key lock on the channel, and the wipe waits for them.
function matching(trx: TenantDb, { workspaceId, provider, subjectId }: Input) {
  return trx
    .selectFrom('social_accounts')
    .select(['id', 'status', 'status_reason'])
    .where('workspace_id', '=', workspaceId)
    .where('provider', '=', provider)
    .where((eb) => {
      const bySubject = eb('provider_subject_id', '=', subjectId);
      return BY_ACCOUNT_ID.has(provider)
        ? eb.or([bySubject, eb('provider_account_id', '=', subjectId)])
        : bySubject;
    })
    .orderBy('id')
    .forNoKeyUpdate()
    .execute();
}

function audit(step: Step, action: string, reason?: string): Promise<void> {
  const { trx, request, account, operator } = step;
  const event = {
    workspaceId: request.workspaceId,
    accountId: account.id,
    action,
    reason,
    operator,
  };
  return auditChannel(trx, { ...event, correlationId: request.requestId });
}

async function deleteData(step: Step): Promise<void> {
  const { trx, account } = step;
  const channel = { workspaceId: step.request.workspaceId, accountId: account.id };
  await deleteCredentials(trx, channel);
  if (account.status === 'disconnected' && account.status_reason === DATA_DELETION_REQUESTED)
    return;
  await wipeEverything(trx, channel, DATA_DELETION_REQUESTED);
  await audit(step, DATA_DELETED);
}

async function deauthorize(step: Step): Promise<void> {
  const { trx, account, request } = step;
  const { workspaceId, requestId } = request;
  let flagged = false;
  if (account.status === 'active') {
    const { now } = await trx.selectNoFrom(sql<Date>`now()`.as('now')).executeTakeFirstOrThrow();
    flagged = await flagAccount(trx, {
      workspaceId,
      socialAccountId: account.id,
      fence: { unchangedSince: now },
      incident: 'auth_revoked',
      action: DEAUTHORIZED,
      correlationId: requestId,
    });
  }
  const deleted = await deleteCredentials(trx, { workspaceId, accountId: account.id });
  if (!flagged && deleted > 0) await audit(step, 'channel.credentials_deleted', 'deauthorized');
}

// A channel that was connected again after an earlier call for this request keeps its new credential.
async function handledBefore(
  trx: TenantDb,
  { workspaceId, requestId }: Step['request'],
): Promise<ReadonlySet<string | null>> {
  const rows = await trx
    .selectFrom('audit_events')
    .select('resource_id')
    .where('workspace_id', '=', workspaceId)
    .where('correlation_id', '=', requestId)
    .execute();
  return new Set(rows.map((row) => row.resource_id));
}

// Counted from the audit log, also after an earlier call for the same request, so a lost answer changes no number.
async function changedBy(
  trx: TenantDb,
  { workspaceId, requestId }: Step['request'],
): Promise<number> {
  const { changed } = await trx
    .selectFrom('audit_events')
    .select(sql<number>`count(distinct resource_id)::integer`.as('changed'))
    .where('workspace_id', '=', workspaceId)
    .where('correlation_id', '=', requestId)
    .where('action', 'in', [DATA_DELETED, DEAUTHORIZED])
    .executeTakeFirstOrThrow();
  return changed;
}

export async function applyRequest(
  { db }: MetaDeps,
  request: Input,
): Promise<BrokerAnswer<'meta.apply'>> {
  if (!takesMetaCallbacks(request.provider)) throw new InvalidRequest('not a network of Meta');
  return await retryDeadlock(() =>
    db.withTenant(request.workspaceId, { kind: 'system' }, async (trx) => {
      const accounts = await matching(trx, request);
      const handled = await handledBefore(trx, request);
      for (const account of accounts.filter(({ id }) => !handled.has(id))) {
        const step = { trx, request, account };
        if (request.kind === 'deletion') await deleteData(step);
        else await deauthorize(step);
      }
      return { changed: await changedBy(trx, request) };
    }),
  );
}

// The operator's command for one channel that a restore brought back. Whoever it belongs to now, nothing else of theirs is touched.
export async function emptyChannel(
  { db }: MetaDeps,
  request: BrokerInput<'meta.empty_channel'>,
): Promise<BrokerAnswer<'meta.empty_channel'>> {
  return await retryDeadlock(() =>
    db.withTenant(request.workspaceId, { kind: 'system' }, async (trx) => {
      const account = await trx
        .selectFrom('social_accounts')
        .select(['id', 'provider', 'status', 'status_reason'])
        .where('workspace_id', '=', request.workspaceId)
        .where('id', '=', request.accountId)
        .forNoKeyUpdate()
        .executeTakeFirst();
      if (account === undefined) return { changed: 0 };
      if (!takesMetaCallbacks(account.provider)) throw new InvalidRequest('not a network of Meta');
      const handled = await handledBefore(trx, request);
      if (!handled.has(account.id)) await deleteData({ trx, request, account, operator: true });
      return { changed: await changedBy(trx, request) };
    }),
  );
}
