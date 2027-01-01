import type { Actor, Database, DB, TenantDb } from '@kronaut/db';
import type { ExpressionBuilder } from 'kysely';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { outdateExports } from '../../infrastructure/exports/outdate.ts';
import { clearLabels, deleteNumbers, UNKNOWN_KIND } from './copies.ts';
import { type Accounts, dataDue, deletionDue, type RetentionRule } from './retention-rules.ts';

const SYSTEM: Actor = { kind: 'system' };

// A network's rule keeps the links to the posts (ADR-0060), a person's request through Meta doesn't (ADR-0132).
export type PurgeReason =
  { readonly what: 'requested' } | { readonly what: 'all'; readonly rule: RetentionRule };

export const REQUESTED: PurgeReason = { what: 'requested' };

export interface DataPurge {
  readonly workspaceId: string;
  readonly reason: PurgeReason;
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

function holdsLinks(eb: Accounts, workspaceId: string) {
  return eb.or([
    eb.exists(
      eb
        .selectFrom('destination_sends as s')
        .select('s.position')
        .where('s.workspace_id', '=', workspaceId)
        .whereRef('s.social_account_id', '=', 'a.id')
        .where('s.remote_url', 'is not', null),
    ),
    eb.exists(
      eb
        .selectFrom('post_destinations as d')
        .select('d.id')
        .where('d.workspace_id', '=', workspaceId)
        .whereRef('d.social_account_id', '=', 'a.id')
        .where((inner) =>
          inner.or([
            inner('d.remote_url', 'is not', null),
            inner.exists(
              inner
                .selectFrom('destination_items as i')
                .select('i.position')
                .where('i.workspace_id', '=', workspaceId)
                .whereRef('i.destination_id', '=', 'd.id')
                .where('i.remote_url', 'is not', null),
            ),
            inner.exists(
              inner
                .selectFrom('publish_attempts as t')
                .select('t.id')
                .where('t.workspace_id', '=', workspaceId)
                .whereRef('t.destination_id', '=', 'd.id')
                .where('t.remote_url', 'is not', null),
            ),
          ]),
        ),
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
        .where((inner) =>
          inner.or([inner('d.account_label', '<>', ''), destinationMetrics(inner, workspaceId)]),
        ),
    ),
  ]);
}

async function lapsedAccounts(
  trx: TenantDb,
  { workspaceId, reason, batch }: DataPurge,
  after: string | null,
): Promise<string[]> {
  const rows = await trx
    .selectFrom('social_accounts as a')
    .select('a.id')
    .where('a.workspace_id', '=', workspaceId)
    .where((eb) =>
      reason.what === 'all'
        ? eb.and([dataDue(eb, reason.rule), holdsData(eb, workspaceId)])
        : eb.and([
            deletionDue(eb),
            eb.or([
              eb('a.account_kind', '<>', UNKNOWN_KIND),
              holdsData(eb, workspaceId),
              holdsLinks(eb, workspaceId),
            ]),
          ]),
    )
    .$if(after !== null, (query) => query.where('a.id', '>', after))
    .orderBy('a.id')
    .limit(batch)
    .execute();
  return rows.map((row) => row.id);
}

// For a network's rule the numbers and the names on posts go last, and only for a channel the broker found due: one that was connected again meanwhile keeps
// them. When the run stops in between, the numbers left behind let the next run find the channel again.
export async function purgeLapsedData(
  { db, broker }: PurgeDeps,
  purge: DataPurge,
): Promise<number> {
  const { workspaceId, correlationId } = purge;
  const { what } = purge.reason;
  let total = 0;
  let after: string | null = null;
  for (;;) {
    const accounts: string[] = await db.withTenant(workspaceId, SYSTEM, (trx) =>
      lapsedAccounts(trx, purge, after),
    );
    for (const accountId of accounts) {
      const channel = { workspaceId, accountId };
      const ask = { ...channel, what, correlationId };
      if (!(await askBroker(broker, 'channel.drop_data', ask)).due) continue;
      if (what === 'all') {
        await db.withTenant(workspaceId, SYSTEM, async (trx) => {
          await clearLabels(trx, channel);
          await deleteNumbers(trx, channel);
          await outdateExports(trx, workspaceId);
        });
      }
      total++;
    }
    after = accounts.at(-1) ?? null;
    if (accounts.length < purge.batch) return total;
  }
}
