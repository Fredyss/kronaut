import {
  type AnalyticsResult,
  analyticsScheduleOf,
  encodePublicId,
  isCreditsDepleted,
  POST_METRICS,
  type PostMetrics,
  type ProviderError,
  type ProviderRuntime,
  stopsAnalytics,
  toDate,
} from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { toProviderFailure } from '@kronaut/providers/failure';
import { Temporal } from 'temporal-polyfill';
import { createBaseContext, type ProviderEntry } from '../../base/providers/providers.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { type PullOutcome, pullFailure, resumeAt } from './failure-policy.ts';
import { deferFollowerRead, pullFollowers } from './followers.ts';
import { pullPlanOf, stepInside } from './seed.ts';
import {
  errorFields,
  metricValue,
  type PullDeps,
  type Run,
  type Source,
  sourceOf,
} from './source.ts';
import {
  type DueRow,
  deferPulls,
  dueRows,
  endPulls,
  insertSnapshots,
  latestSnapshots,
  purgeSnapshots,
  type Snapshot,
  settlePull,
  snapshotKey,
} from './store.ts';

export type { PullDeps } from './source.ts';

const TASK = 'analytics_pull';
const LIMITS = { total: 100, perChannel: 25 };
const SYSTEM: Actor = { kind: 'system' };

type ReadAnalytics = NonNullable<ProviderRuntime['analytics']>;

interface Channel {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly entry: ProviderEntry;
  readonly read: ReadAnalytics;
  readonly rows: readonly DueRow[];
  readonly source: Source;
}

type RowResult =
  | { readonly kind: 'metrics'; readonly metrics: PostMetrics }
  | { readonly kind: 'error'; readonly error: ProviderError }
  | { readonly kind: 'request_error'; readonly error: ProviderError }
  | { readonly kind: 'unread' };

interface Fetched {
  readonly results: ReadonlyMap<DueRow, RowResult>;
  readonly apiVersion: string;
  readonly observedAt: Date;
}

function outcomeOf(result: RowResult): PullOutcome | null {
  if (result.kind === 'unread') return null;
  if (result.kind === 'metrics') return 'advance';
  return pullFailure(result.error);
}

// A provider may read only part of the batch to stay in its budget; the rest stays due.
function rowResult(result: AnalyticsResult, remoteId: string): RowResult {
  if (Object.hasOwn(result.posts, remoteId)) {
    return { kind: 'metrics', metrics: result.posts[remoteId] ?? {} };
  }
  const failed = result.failed ?? {};
  const error = Object.hasOwn(failed, remoteId) ? failed[remoteId] : undefined;
  return error === undefined ? { kind: 'unread' } : { kind: 'error', error };
}

function changed(
  row: DueRow,
  metrics: PostMetrics,
  latest: ReadonlyMap<string, number | null>,
): Snapshot[] {
  return POST_METRICS.flatMap((metric) => {
    if (!Object.hasOwn(metrics, metric)) return [];
    const value = metricValue(metrics[metric]);
    const key = snapshotKey(row.destinationId, metric);
    if (latest.has(key) && latest.get(key) === value) return [];
    return [{ destinationId: row.destinationId, metric, value }];
  });
}

async function changedSnapshots(
  trx: TenantDb,
  channel: Channel,
  results: Fetched['results'],
): Promise<Snapshot[]> {
  const ids = channel.rows.map((row) => row.destinationId);
  const latest = await latestSnapshots(trx, channel.workspaceId, ids);
  return [...results].flatMap(([row, result]) =>
    result.kind === 'metrics' ? changed(row, result.metrics, latest) : [],
  );
}

// Only a post the network itself reported missing; a failed request must never wipe a whole channel's history.
function purges(channel: Channel, result: RowResult): boolean {
  if (result.kind !== 'error') return false;
  const { error } = result;
  const missing = error.kind === 'permanent' && error.code === 'not_found';
  return missing && analyticsScheduleOf(channel.entry.manifest).purgeOnMissing;
}

async function settle(trx: TenantDb, run: Run, channel: Channel, fetched: Fetched) {
  const scope = { workspaceId: channel.workspaceId, now: run.deps.now() };
  for (const [row, result] of fetched.results) {
    if (result.kind === 'error' && stopsAnalytics(result.error)) {
      await deferPulls(trx, scope, [row], result.error);
      continue;
    }
    const outcome = outcomeOf(result);
    if (outcome === null) continue;
    run.counts.pulled++;
    const settled = await settlePull(
      trx,
      { ...scope, plan: pullPlanOf(channel.entry.manifest, row.postType) },
      row,
      outcome,
    );
    if (purges(channel, result)) await purgeSnapshots(trx, channel.workspaceId, row.destinationId);
    if (settled === 'done') run.counts.done++;
    if (settled === 'transient') run.counts.retried++;
  }
}

async function write(run: Run, channel: Channel, fetched: Fetched): Promise<void> {
  await run.deps.db.withTenant(channel.workspaceId, SYSTEM, async (trx) => {
    const snapshots = await changedSnapshots(trx, channel, fetched.results);
    run.counts.snapshots += await insertSnapshots(trx, channel.workspaceId, snapshots, {
      provider: channel.entry.manifest.id,
      apiVersion: fetched.apiVersion,
      observedAt: fetched.observedAt,
    });
    await settle(trx, run, channel, fetched);
  });
}

async function stop(run: Run, channel: Channel, error: ProviderError): Promise<void> {
  run.counts.stopped++;
  run.deps.logger.warn(
    {
      task: TASK,
      channel: encodePublicId('socialAccount', channel.accountId),
      reason: error.kind,
      rows: channel.rows.length,
    },
    'analytics pulls for a channel stopped for this run',
  );
  const scope = { workspaceId: channel.workspaceId, now: run.deps.now() };
  await run.deps.db.withTenant(channel.workspaceId, SYSTEM, async (trx) => {
    await deferPulls(trx, scope, channel.rows, error);
    if (isCreditsDepleted(error)) await deferFollowerRead(trx, channel, resumeAt(scope.now, error));
  });
}

async function fetchResults(run: Run, channel: Channel): Promise<Fetched | ProviderError> {
  const { deps } = run;
  const ctx = createBaseContext(channel.entry, deps.logger, new AbortController().signal, deps.now);
  const remoteIds = [...new Set(channel.rows.map((row) => row.remoteId))];
  const postTypes = Object.fromEntries(channel.rows.map((row) => [row.remoteId, row.postType]));
  try {
    const result = await channel.read(ctx, { ...channel.source, remoteIds, postTypes });
    const results = new Map(channel.rows.map((row) => [row, rowResult(result, row.remoteId)]));
    const observedAt = toDate(deps.now());
    return { results, apiVersion: result.apiVersion, observedAt };
  } catch (err) {
    const error = toProviderFailure(err, 'none').error;
    if (stopsAnalytics(error)) return error;
    const results = new Map(
      channel.rows.map((row): [DueRow, RowResult] => [row, { kind: 'request_error', error }]),
    );
    return { results, apiVersion: '', observedAt: toDate(deps.now()) };
  }
}

async function pullChannel(run: Run, channel: Channel): Promise<void> {
  const fetched = await fetchResults(run, channel);
  if ('kind' in fetched) await stop(run, channel, fetched);
  else await write(run, channel, fetched);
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

async function channelOf(
  trx: TenantDb,
  run: Run,
  ref: { readonly workspaceId: string; readonly accountId: string },
  rows: readonly DueRow[],
): Promise<Channel | 'unreadable' | null> {
  const entry = run.deps.providers.get(rows[0]?.provider ?? '');
  const read = entry?.manifest.capabilities.analytics ? entry.runtime.analytics : undefined;
  if (entry === undefined || read === undefined) return null;
  const source = await sourceOf(trx, run.deps, { ...ref, entry });
  return source === null || source === 'unreadable'
    ? source
    : { ...ref, entry, read, rows, source };
}

// A row can sit on a step its post type's window or its provider's schedule no longer covers (a manifest change); the network has nothing left to read for it.
async function endExpired(
  trx: TenantDb,
  run: Run,
  workspaceId: string,
  rows: readonly DueRow[],
): Promise<DueRow[]> {
  const entry = run.deps.providers.get(rows[0]?.provider ?? '');
  if (entry === undefined) return [...rows];
  const now = run.deps.now();
  const expired = rows.filter((row) => {
    const plan = pullPlanOf(entry.manifest, row.postType);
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
    const rows = await dueRows(trx, workspaceId, run.observedAt, LIMITS);
    const scope = { workspaceId, now: run.deps.now() };
    const channels: Channel[] = [];
    for (const [accountId, due] of groupByChannel(rows)) {
      const group = await endExpired(trx, run, workspaceId, due);
      if (group.length === 0) continue;
      const channel = await channelOf(trx, run, { workspaceId, accountId }, group);
      if (typeof channel === 'object' && channel !== null) {
        channels.push(channel);
        continue;
      }
      if (channel === 'unreadable') run.counts.unreadable++;
      else run.counts.skipped++;
      await deferPulls(trx, scope, group, null);
    }
    return channels;
  });
}

async function pullPosts(run: Run, workspaceId: string): Promise<void> {
  for (const channel of await loadChannels(run, workspaceId)) {
    run.counts.channels++;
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
