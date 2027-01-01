import { randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import { askBroker } from '../../base/broker/ask.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { type PurgeDeps, purgeLapsedData, REQUESTED } from './data-retention.ts';
import { credentialsDue, retentionRules } from './retention-rules.ts';

const WALK = { task: CRON_TASKS.credentialRetention, closed: 'visit' } as const;
const ACCOUNT_BATCH = 100;
const SYSTEM: Actor = { kind: 'system' };

interface CredentialPurge {
  readonly workspaceId: string;
  readonly batch: number;
  readonly correlationId: string;
}

export type RetentionDeps = PurgeDeps & {
  readonly logger: Logger;
  readonly providers: ProviderRegistry;
};

async function expiredAccounts(
  trx: TenantDb,
  { workspaceId, batch }: CredentialPurge,
  after: string | null,
): Promise<string[]> {
  const rows = await trx
    .selectFrom('social_accounts as a')
    .select('a.id')
    .where('a.workspace_id', '=', workspaceId)
    .where(credentialsDue)
    .where((eb) =>
      eb.exists(
        eb
          .selectFrom('account_credentials as c')
          .select('c.id')
          .where('c.workspace_id', '=', workspaceId)
          .whereRef('c.social_account_id', '=', 'a.id'),
      ),
    )
    .$if(after !== null, (query) => query.where('a.id', '>', after))
    .orderBy('a.id')
    .limit(batch)
    .execute();
  return rows.map((row) => row.id);
}

async function purgeWorkspace({ db, broker }: PurgeDeps, purge: CredentialPurge): Promise<number> {
  const { workspaceId, batch, correlationId } = purge;
  let total = 0;
  let after: string | null = null;
  for (;;) {
    const accounts: string[] = await db.withTenant(workspaceId, SYSTEM, (trx) =>
      expiredAccounts(trx, purge, after),
    );
    for (const accountId of accounts) {
      const channel = { workspaceId, accountId, what: 'credentials', correlationId } as const;
      total += (await askBroker(broker, 'channel.drop_data', channel)).credentials;
    }
    after = accounts.at(-1) ?? null;
    if (accounts.length < batch) return total;
  }
}

export async function purgeDisconnectedCredentials(
  deps: RetentionDeps,
  batch: number = ACCOUNT_BATCH,
): Promise<string> {
  const counts = { workspaces: 0, credentials: 0, purgedAccounts: 0, failed: 0 };
  const rules = retentionRules(deps.providers);
  const correlationId = randomUUID();
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    counts.workspaces++;
    counts.credentials += await purgeWorkspace(deps, { workspaceId, batch, correlationId });
    const reasons = [REQUESTED, ...rules.map((rule) => ({ what: 'all', rule }) as const)];
    for (const reason of reasons) {
      const purge = { workspaceId, reason, batch: ACCOUNT_BATCH, correlationId };
      counts.purgedAccounts += await purgeLapsedData(deps, purge);
    }
  });
}
