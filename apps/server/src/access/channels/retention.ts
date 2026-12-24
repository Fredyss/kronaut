import { randomUUID } from 'node:crypto';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { auditChannel } from './audit/system-audit.ts';
import { purgeLapsedData, retentionRules } from './data-retention.ts';
import { deleteCredentials } from './disconnect.ts';

export const DISCONNECTED_CREDENTIAL_DAYS = 30;
const ACCOUNT_BATCH = 100;
const WORKSPACE_PAGE = 1000;
const SYSTEM: Actor = { kind: 'system' };

interface CredentialPurge {
  readonly workspaceId: string;
  readonly batch: number;
  readonly correlationId: string;
}

function expiredAccounts(trx: TenantDb, { workspaceId, batch }: CredentialPurge) {
  return trx
    .selectFrom('social_accounts as a')
    .select('a.id')
    .where('a.workspace_id', '=', workspaceId)
    .where('a.status', '=', 'disconnected')
    .where(
      'a.status_changed_at',
      '<',
      sql<Date>`now() - make_interval(days => ${DISCONNECTED_CREDENTIAL_DAYS})`,
    )
    .where((eb) =>
      eb.exists(
        eb
          .selectFrom('account_credentials as c')
          .select('c.id')
          .where('c.workspace_id', '=', workspaceId)
          .whereRef('c.social_account_id', '=', 'a.id'),
      ),
    )
    .orderBy('a.id')
    .limit(batch)
    .forUpdate()
    .execute();
}

async function purgeWorkspace(db: Database, purge: CredentialPurge): Promise<number> {
  const { workspaceId, batch, correlationId } = purge;
  let total = 0;
  for (;;) {
    const accounts = await db.withTenant(workspaceId, SYSTEM, async (trx) => {
      const expired = await expiredAccounts(trx, purge);
      for (const { id: accountId } of expired) {
        const deleted = await deleteCredentials(trx, { workspaceId, accountId });
        if (deleted === 0) continue;
        total += deleted;
        await auditChannel(trx, {
          workspaceId,
          accountId,
          action: 'channel.credentials_deleted',
          correlationId,
          reason: 'retention',
        });
      }
      return expired.length;
    });
    if (accounts < batch) return total;
  }
}

export async function purgeDisconnectedCredentials(
  db: Database,
  providers: ProviderRegistry,
  batch: number = ACCOUNT_BATCH,
): Promise<string> {
  const counts = { workspaces: 0, credentials: 0, purgedAccounts: 0 };
  const rules = retentionRules(providers);
  const correlationId = randomUUID();
  let after: string | null = null;
  for (;;) {
    const page = await db.sweeps.workspaces(after, WORKSPACE_PAGE);
    for (const workspaceId of page) {
      counts.workspaces++;
      counts.credentials += await purgeWorkspace(db, { workspaceId, batch, correlationId });
      for (const rule of rules) {
        const purge = { workspaceId, rule, batch: ACCOUNT_BATCH, correlationId };
        counts.purgedAccounts += await purgeLapsedData(db, purge);
      }
    }
    after = page.at(-1) ?? null;
    if (page.length < WORKSPACE_PAGE) return JSON.stringify(counts);
  }
}
