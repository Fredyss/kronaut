import type { DocJson } from '@kronaut/compose';
import { encodePublicId, POST_METRICS } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { excerptOf, loadMains } from '../../../access/post-access/reads.ts';
import type { DayRange } from '../day-range.ts';
import { latestSnapshots, snapshotKey, storedValue } from '../store.ts';
import { type AccountFilter, accountRows, type SummaryScope } from './channels.ts';
import { dayTotals, topDestinations } from './posts.ts';
import { type Summary, SummarySchema } from './schema.ts';
import { channelSummaries, sumTotals } from './totals.ts';

async function topPosts(trx: TenantDb, scope: SummaryScope, showPosts: boolean) {
  const rows = await topDestinations(trx, scope);
  const ids = rows.map((row) => row.id);
  const latest = await latestSnapshots(trx, scope.workspaceId, ids);
  const mains = showPosts
    ? await loadMains(trx, scope.workspaceId, [...new Set(rows.map((row) => row.post_id))])
    : [];
  const excerpts = new Map(
    mains.map((main) => [main.post_id, excerptOf(main.doc as unknown as DocJson)]),
  );
  return rows.map((row) => ({
    postId: encodePublicId('post', row.post_id),
    destinationId: encodePublicId('destination', row.id),
    channelId: encodePublicId('socialAccount', row.social_account_id),
    publishedAt: row.published_at.toISOString(),
    remoteUrl: showPosts ? row.remote_url : null,
    excerpt: showPosts ? (excerpts.get(row.post_id) ?? '') : null,
    engagements: storedValue(row.engagements),
    views: storedValue(row.views),
    metrics: Object.fromEntries(
      POST_METRICS.flatMap((metric) => {
        const key = snapshotKey(row.id, metric);
        return latest.has(key) ? [[metric, latest.get(key) ?? null]] : [];
      }),
    ),
  }));
}

export interface SummaryRequest {
  readonly workspaceId: string;
  readonly range: DayRange;
  readonly filter: AccountFilter;
  readonly showPosts: boolean;
}

export function emptySummary(range: DayRange): Summary {
  return { ...range, totals: sumTotals([]), channels: [], days: [], topPosts: [] };
}

export async function readSummary(trx: TenantDb, request: SummaryRequest): Promise<Summary> {
  const { workspaceId, range, filter } = request;
  const accounts = await accountRows(trx, workspaceId, filter);
  if (accounts.length === 0) return emptySummary(range);
  const scope: SummaryScope = {
    workspaceId,
    scope: filter.scope,
    accountIds: accounts.map((account) => account.id),
    range,
  };
  const channels = await channelSummaries(trx, scope, accounts);
  const days = await dayTotals(trx, scope);
  return SummarySchema.parse({
    ...range,
    totals: sumTotals(channels),
    channels,
    days: days.map((row) => ({
      day: row.day,
      destinations: Number(row.destinations),
      engagements: storedValue(row.engagements),
      views: storedValue(row.views),
    })),
    topPosts: await topPosts(trx, scope, request.showPosts),
  });
}
