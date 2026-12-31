import {
  analyticsScheduleOf,
  encodePublicId,
  POST_METRICS,
  type PostMetrics,
  type ProviderManifest,
  toDate,
} from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer } from '../../base/broker/actions.ts';
import { MAX_POSTS_READ } from '../../base/broker/analytics-actions.ts';
import { askBroker } from '../../base/broker/ask.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { markWeekRead } from './best-times/week-read.ts';
import { deferFollowerRead, pullFollowers } from './followers.ts';
import { errorFields, inAnHour, type PullDeps, type Run } from './run.ts';
import { pullPlanOf, stepInside } from './seed.ts';
import {
  type DueRow,
  deferPulls,
  dueRows,
  endPulls,
  insertSnapshots,
  latestSnapshots,
  type PullOutcome,
  purgeSnapshots,
  type Snapshot,
  settlePull,
  snapshotKey,
} from './store.ts';

const TASK = 'analytics_pull';
const LIMITS = { total: 100, perChannel: MAX_POSTS_READ };
const SYSTEM: Actor = { kind: 'system' };

type Answer = BrokerAnswer<'analytics.post'>;
type Read = Extract<Answer, { kind: 'read' }>;
type PostRead = Read['posts'][number]['read'];
type Paused = Extract<Answer, { kind: 'paused' }>;

interface Channel {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly manifest: ProviderManifest;
  readonly rows: readonly DueRow[];
}

type Results = ReadonlyMap<DueRow, PostRead>;

function changed(
  row: DueRow,
  metrics: PostMetrics,
  latest: ReadonlyMap<string, number | null>,
): Snapshot[] {
  return POST_METRICS.flatMap((metric) => {
    const value = metrics[metric];
    if (value === undefined) return [];
    const key = snapshotKey(row.destinationId, metric);
    if (latest.has(key) && latest.get(key) === value) return [];
    return [{ destinationId: row.destinationId, metric, value }];
  });
}

// A network can leave out a metric it gave before, for example when its insights fail; that read doesn't hold the post's numbers at that age.
function complete(
  row: DueRow,
  { metrics, again }: Extract<PostRead, { kind: 'metrics' }>,
  latest: ReadonlyMap<string, number | null>,
): boolean {
  if (again === true) return false;
  return POST_METRICS.every(
    (metric) =>
      metrics[metric] !== undefined || !latest.has(snapshotKey(row.destinationId, metric)),
  );
}

async function writeSnapshots(
  trx: TenantDb,
  run: Run,
  { workspaceId, manifest, rows }: Channel,
  { results, apiVersion }: { readonly results: Results; readonly apiVersion: string },
) {
  const ids = rows.map((row) => row.destinationId);
  const latest = await latestSnapshots(trx, workspaceId, ids);
  const reads = [...results].flatMap(([row, read]) =>
    read.kind === 'metrics' ? [{ row, read }] : [],
  );
  const now = run.deps.now();
  const snapshots = reads.flatMap(({ row, read }) => changed(row, read.metrics, latest));
  run.counts.snapshots += await insertSnapshots(trx, workspaceId, snapshots, {
    provider: manifest.id,
    apiVersion,
    observedAt: toDate(now),
  });
  const whole = reads.filter(({ row, read }) => complete(row, read, latest));
  await markWeekRead(
    trx,
    { workspaceId, now },
    whole.map(({ row }) => row),
  );
}

function outcomeOf(read: Exclude<PostRead, { kind: 'paused' }>): PullOutcome {
  if (read.kind === 'metrics') return read.again === true ? 'transient' : 'advance';
  return read.kind === 'missing' ? 'done' : read.outcome;
}

async function settle(trx: TenantDb, run: Run, channel: Channel, results: Results) {
  const { workspaceId, manifest } = channel;
  const scope = { workspaceId, now: run.deps.now() };
  const { purgeOnMissing } = analyticsScheduleOf(manifest);
  const missing: string[] = [];
  for (const [row, read] of results) {
    if (read.kind === 'paused') {
      await deferPulls(trx, workspaceId, [row], new Date(read.until));
      continue;
    }
    run.counts.pulled++;
    const plan = pullPlanOf(manifest, row.postType);
    const settled = await settlePull(trx, { ...scope, plan }, row, outcomeOf(read));
    // Only a post the network itself reported missing; a failed request must never wipe a whole channel's history.
    if (read.kind === 'missing' && purgeOnMissing) missing.push(row.destinationId);
    if (settled === 'done') run.counts.done++;
    if (settled === 'transient') run.counts.retried++;
  }
  await purgeSnapshots(trx, workspaceId, missing);
}

async function write(run: Run, channel: Channel, results: Results, apiVersion: string) {
  await run.deps.db.withTenant(channel.workspaceId, SYSTEM, async (trx) => {
    await writeSnapshots(trx, run, channel, { results, apiVersion });
    await settle(trx, run, channel, results);
  });
}

async function pause(run: Run, channel: Channel, { until, reason, wholeChannel }: Paused) {
  const { workspaceId, accountId, rows } = channel;
  run.counts.stopped++;
  run.deps.logger.warn(
    {
      task: TASK,
      channel: encodePublicId('socialAccount', accountId),
      reason,
      rows: rows.length,
    },
    'analytics pulls for a channel stopped for this run',
  );
  await run.deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    await deferPulls(trx, workspaceId, rows, new Date(until));
    if (wholeChannel) await deferFollowerRead(trx, channel, new Date(until));
  });
}

async function skip(run: Run, channel: Channel, why: 'skipped' | 'unreadable'): Promise<void> {
  run.counts[why]++;
  await run.deps.db.withTenant(channel.workspaceId, SYSTEM, (trx) =>
    deferPulls(trx, channel.workspaceId, channel.rows, inAnHour(run.deps.now())),
  );
}

function resultsOf(rows: readonly DueRow[], { posts }: Read): Results {
  const reads = new Map(posts.map(({ destinationId, read }) => [destinationId, read]));
  return new Map(
    rows.flatMap((row) => {
      const read = reads.get(row.destinationId);
      return read === undefined ? [] : [[row, read] as const];
    }),
  );
}

async function pullChannel(run: Run, channel: Channel): Promise<void> {
  const { workspaceId, accountId, manifest, rows } = channel;
  if (!manifest.capabilities.analytics) return await skip(run, channel, 'skipped');
  const destinationIds = rows.map((row) => row.destinationId);
  const answer = await askBroker(run.deps.broker, 'analytics.post', {
    workspaceId,
    accountId,
    destinationIds,
  });
  if (answer.kind === 'skipped' || answer.kind === 'unreadable') {
    return await skip(run, channel, answer.kind);
  }
  run.counts.channels++;
  if (answer.kind === 'paused') return await pause(run, channel, answer);
  if (answer.kind === 'failed') {
    return await write(run, channel, new Map(rows.map((row) => [row, answer])), '');
  }
  await write(run, channel, resultsOf(rows, answer), answer.apiVersion);
}

function groupByChannel(rows: readonly DueRow[]): Map<string, DueRow[]> {
  const groups = new Map<string, DueRow[]>();
  for (const row of rows) {
    const group = groups.get(row.accountId) ?? [];
    group.push(row);
    groups.set(row.accountId, group);
  }
  return groups;
}

// A row can sit on a step its post type's window or its provider's schedule no longer covers (a manifest change); the network has nothing left to read for it.
async function endExpired(
  trx: TenantDb,
  run: Run,
  { workspaceId, manifest, rows }: Channel,
): Promise<DueRow[]> {
  const now = run.deps.now();
  const expired = rows.filter((row) => {
    const plan = pullPlanOf(manifest, row.postType);
    if (!stepInside(row.step, plan)) return true;
    const { windowHours } = plan;
    if (windowHours === undefined) return false;
    return Temporal.Instant.compare(row.publishedAt.add({ hours: windowHours }), now) <= 0;
  });
  await endPulls(trx, workspaceId, expired);
  run.counts.done += expired.length;
  return rows.filter((row) => !expired.includes(row));
}

async function loadChannels(run: Run, workspaceId: string): Promise<Channel[]> {
  return await run.deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const due = await dueRows(trx, workspaceId, run.observedAt, LIMITS);
    const channels: Channel[] = [];
    for (const [accountId, all] of groupByChannel(due)) {
      const manifest = run.deps.providers.get(all[0]?.provider ?? '')?.manifest;
      if (manifest === undefined) {
        run.counts.skipped++;
        await deferPulls(trx, workspaceId, all, inAnHour(run.deps.now()));
        continue;
      }
      const channel = { workspaceId, accountId, manifest, rows: all };
      const rows = await endExpired(trx, run, channel);
      if (rows.length > 0) channels.push({ ...channel, rows });
    }
    return channels;
  });
}

async function pullPosts(run: Run, workspaceId: string): Promise<void> {
  for (const channel of await loadChannels(run, workspaceId)) {
    try {
      await pullChannel(run, channel);
    } catch (err) {
      run.counts.failed++;
      run.deps.logger.error(
        {
          task: TASK,
          channel: encodePublicId('socialAccount', channel.accountId),
          ...errorFields(err),
        },
        'analytics pull failed for a channel',
      );
    }
  }
}

async function pullWorkspace(run: Run, workspaceId: string): Promise<void> {
  await pullPosts(run, workspaceId);
  await pullFollowers(run, workspaceId);
}

export async function pullAnalytics(deps: PullDeps): Promise<string> {
  const { kind } = await deps.broker.call('ping', {});
  if (kind !== 'answer') return JSON.stringify({ broker: 'down' });
  const counts: Run['counts'] = {
    channels: 0,
    pulled: 0,
    snapshots: 0,
    done: 0,
    retried: 0,
    stopped: 0,
    skipped: 0,
    unreadable: 0,
    followerChecks: 0,
    followers: 0,
    failed: 0,
  };
  const run: Run = { deps, observedAt: toDate(deps.now()), counts };
  return await sweepCron(deps, { task: TASK, closed: 'skip' }, counts, (workspaceId) =>
    pullWorkspace(run, workspaceId),
  );
}
