import type { Actor, Database, DB, TenantDb } from '@kronaut/db';
import type { ExpressionBuilder } from 'kysely';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { outdateExports } from '../../infrastructure/exports/outdate.ts';
import { type Accounts, dataDue, type RetentionRule } from './retention-rules.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface DataPurge {
  readonly workspaceId: string;
  readonly rule: RetentionRule;
  readonly batch: number;
  readonly correlationId: string;
}

export interface PurgeDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
}

type Destinations = ExpressionBuilder<DB & { d: DB['post_destinations'] }, 'd'>;

function destinationMetrics(eb: Destinations, workspaceId: string) {
  return eb.or([
    eb.exists(
      eb
        .selectFrom('post_metric_snapshots as s')
        .select('s.metric')
        .where('s.workspace_id', '=', workspaceId)
        .whereRef('s.destination_id', '=', 'd.id'),
    ),
    eb.exists(
      eb
        .selectFrom('destination_metric_pulls as p')
        .select('p.step')
        .where('p.workspace_id', '=', workspaceId)
        .whereRef('p.destination_id', '=', 'd.id'),
    ),
  ]);
}

function holdsData(eb: Accounts, workspaceId: string) {
  return eb.or([
    eb('a.display_name', '<>', ''),
    eb('a.handle', 'is not', null),
    eb('a.profile_url', 'is not', null),
    eb('a.provider_subject_id', 'is not', null),
    eb.exists(
      eb
        .selectFrom('account_credentials as c')
        .select('c.id')
        .where('c.workspace_id', '=', workspaceId)
        .whereRef('c.social_account_id', '=', 'a.id'),
    ),
    eb.exists(
      eb
        .selectFrom('account_daily_metrics as m')
        .select('m.day')
        .where('m.workspace_id', '=', workspaceId)
        .whereRef('m.social_account_id', '=', 'a.id'),
    ),
    eb.exists(
      eb
        .selectFrom('post_destinations as d')
        .select('d.id')
        .where('d.workspace_id', '=', workspaceId)
        .whereRef('d.social_account_id', '=', 'a.id')
        .where((inner) => destinationMetrics(inner, workspaceId)),
    ),
  ]);
}

async function lapsedAccounts(
  trx: TenantDb,
  { workspaceId, rule, batch }: DataPurge,
  after: string | null,
): Promise<string[]> {
  const rows = await trx
    .selectFrom('social_accounts as a')
    .select('a.id')
    .where('a.workspace_id', '=', workspaceId)
    .where((eb) => dataDue(eb, rule))
    .where((eb) => holdsData(eb, workspaceId))
    .$if(after !== null, (query) => query.where('a.id', '>', after))
    .orderBy('a.id')
    .limit(batch)
    .execute();
  return rows.map((row) => row.id);
}

async function deleteMetrics(trx: TenantDb, workspaceId: string, accountId: string): Promise<void> {
  const destinations = trx
    .selectFrom('post_destinations')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId);
  await trx
    .deleteFrom('account_daily_metrics')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .execute();
  await trx
    .deleteFrom('post_metric_snapshots')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinations)
    .execute();
  await trx
    .deleteFrom('destination_metric_pulls')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinations)
    .execute();
  await outdateExports(trx, workspaceId);
}

// The numbers go last, and only for a channel the broker found due: one that was connected again meanwhile keeps
// them. When the run stops in between, the numbers left behind let the next run find the channel again.
export async function purgeLapsedData(
  { db, broker }: PurgeDeps,
  purge: DataPurge,
): Promise<number> {
  const { workspaceId, correlationId } = purge;
  let total = 0;
  let after: string | null = null;
  for (;;) {
    const accounts: string[] = await db.withTenant(workspaceId, SYSTEM, (trx) =>
      lapsedAccounts(trx, purge, after),
    );
    for (const accountId of accounts) {
      const channel = { workspaceId, accountId, what: 'all', correlationId } as const;
      if (!(await askBroker(broker, 'channel.drop_data', channel)).due) continue;
      await db.withTenant(workspaceId, SYSTEM, (trx) => deleteMetrics(trx, workspaceId, accountId));
      total++;
    }
    after = accounts.at(-1) ?? null;
    if (accounts.length < purge.batch) return total;
  }
}
