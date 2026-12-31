import { analyticsScheduleOf, encodePublicId, toDate } from '@kronaut/core';
import type { Actor, DB, TenantDb } from '@kronaut/db';
import { type ExpressionBuilder, sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import type { ChannelRef } from '../../access/channels/channel-ref.ts';
import type { BrokerAnswer } from '../../base/broker/actions.ts';
import { askBroker } from '../../base/broker/ask.ts';
import { errorFields, type Run, utcDayOf } from './run.ts';
import { MAX_ATTEMPTS, storedValue } from './store.ts';

const MAX_CHANNELS = 50;
const SYSTEM: Actor = { kind: 'system' };

interface FollowerChannel extends ChannelRef {
  readonly provider: string;
}

interface ReadTime {
  readonly at: Date;
  readonly day: string;
}

async function storeFollowers(
  trx: TenantDb,
  channel: FollowerChannel,
  { followers: value, apiVersion }: Extract<BrokerAnswer<'analytics.account'>, { kind: 'read' }>,
  read: ReadTime,
): Promise<boolean> {
  const { workspaceId, accountId } = channel;
  const latest = await trx
    .selectFrom('account_daily_metrics')
    .select('value')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .where('metric', '=', 'followers')
    .orderBy('day', 'desc')
    .limit(1)
    .executeTakeFirst();
  if (latest !== undefined && storedValue(latest.value) === value) return false;
  await trx
    .insertInto('account_daily_metrics')
    .values({
      workspace_id: workspaceId,
      social_account_id: accountId,
      day: read.day,
      metric: 'followers',
      value,
      observed_at: read.at,
      provider: channel.provider,
      api_version: apiVersion,
    })
    .onConflict((oc) => oc.doNothing())
    .execute();
  return true;
}

async function markChecked(trx: TenantDb, { workspaceId, accountId }: ChannelRef, day: string) {
  await trx
    .insertInto('account_metric_pulls')
    .values({ workspace_id: workspaceId, social_account_id: accountId, checked_on: day })
    .onConflict((oc) =>
      oc
        .columns(['workspace_id', 'social_account_id'])
        .doUpdateSet({ checked_on: day, attempts: 0, retry_after: null }),
    )
    .execute();
}

export async function deferFollowerRead(
  trx: TenantDb,
  { workspaceId, accountId }: ChannelRef,
  until: Date,
) {
  await trx
    .insertInto('account_metric_pulls')
    .values({ workspace_id: workspaceId, social_account_id: accountId, retry_after: until })
    .onConflict((oc) =>
      oc.columns(['workspace_id', 'social_account_id']).doUpdateSet({ retry_after: until }),
    )
    .execute();
}

async function countAttempt(trx: TenantDb, channel: ChannelRef, day: string) {
  const { workspaceId, accountId } = channel;
  const row = await trx
    .insertInto('account_metric_pulls')
    .values({ workspace_id: workspaceId, social_account_id: accountId, attempts: 1 })
    .onConflict((oc) =>
      oc
        .columns(['workspace_id', 'social_account_id'])
        .doUpdateSet({ attempts: sql`account_metric_pulls.attempts + 1` }),
    )
    .returning('attempts')
    .executeTakeFirstOrThrow();
  if (row.attempts >= MAX_ATTEMPTS) await markChecked(trx, channel, day);
}

function providersByCadence(run: Run): Map<number, string[]> {
  const groups = new Map<number, string[]>();
  for (const entry of run.deps.providers.list()) {
    if (entry.runtime.accountMetrics === undefined) continue;
    const days = analyticsScheduleOf(entry.manifest).followersEveryDays;
    groups.set(days, [...(groups.get(days) ?? []), entry.manifest.id]);
  }
  return groups;
}

type DueBuilder = ExpressionBuilder<
  DB & { a: DB['social_accounts']; m: DB['account_metric_pulls'] },
  'a' | 'm'
>;

function dueByCadence(eb: DueBuilder, groups: Map<number, string[]>, observedAt: Date) {
  const today = Temporal.Instant.fromEpochMilliseconds(observedAt.getTime());
  return eb.or(
    [...groups].map(([days, providers]) => {
      const since = utcDayOf(today.subtract({ hours: 24 * (days - 1) })).day;
      return eb.and([
        eb('a.provider', 'in', providers),
        eb.or([eb('m.checked_on', 'is', null), eb('m.checked_on', '<', since)]),
      ]);
    }),
  );
}

async function dueChannels(run: Run, workspaceId: string): Promise<FollowerChannel[]> {
  const groups = providersByCadence(run);
  if (groups.size === 0) return [];
  return await run.deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const rows = await trx
      .selectFrom('social_accounts as a')
      .leftJoin('account_metric_pulls as m', (join) =>
        join
          .onRef('m.workspace_id', '=', 'a.workspace_id')
          .onRef('m.social_account_id', '=', 'a.id'),
      )
      .select(['a.id', 'a.provider'])
      .where('a.workspace_id', '=', workspaceId)
      .where('a.status', '=', 'active')
      .where((eb) => dueByCadence(eb, groups, run.observedAt))
      .where((eb) =>
        eb.or([eb('m.retry_after', 'is', null), eb('m.retry_after', '<=', run.observedAt)]),
      )
      .orderBy('m.checked_on', (ob) => ob.asc().nullsFirst())
      .orderBy('a.id')
      .limit(MAX_CHANNELS)
      .execute();
    return rows.map((row) => ({ workspaceId, accountId: row.id, provider: row.provider }));
  });
}

async function readFollowers(run: Run, channel: FollowerChannel): Promise<void> {
  const { db, broker, now } = run.deps;
  const { workspaceId, accountId } = channel;
  const answer = await askBroker(broker, 'analytics.account', { workspaceId, accountId });
  if (answer.kind === 'unreadable') run.counts.unreadable++;
  else if (answer.kind !== 'skipped') run.counts.followerChecks++;
  const readAt = utcDayOf(now());
  await db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if (answer.kind === 'paused') {
      return await deferFollowerRead(trx, channel, new Date(answer.until));
    }
    // Nothing was read, because the channel or its app is switched off.
    if (answer.kind === 'skipped') {
      return await deferFollowerRead(trx, channel, toDate(now().add({ hours: 1 })));
    }
    if (answer.kind === 'failed' && answer.outcome === 'transient') {
      return await countAttempt(trx, channel, readAt.day);
    }
    if (answer.kind === 'read' && (await storeFollowers(trx, channel, answer, readAt))) {
      run.counts.followers++;
    }
    await markChecked(trx, channel, readAt.day);
  });
}

export async function pullFollowers(run: Run, workspaceId: string): Promise<void> {
  for (const channel of await dueChannels(run, workspaceId)) {
    try {
      await readFollowers(run, channel);
    } catch (err) {
      run.counts.failed++;
      run.deps.logger.error(
        {
          task: 'analytics_pull',
          channel: encodePublicId('socialAccount', channel.accountId),
          ...errorFields(err),
        },
        'the follower count could not be stored',
      );
    }
  }
}
