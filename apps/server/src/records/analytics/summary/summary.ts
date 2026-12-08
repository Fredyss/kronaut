import { type AccessScope, decodePublicId } from '@kronaut/core';
import type * as z from 'zod';
import { brandFilter, groupFilter } from '../../../access/post-access/reads.ts';
import { denyError } from '../../../base/http/errors.ts';
import { grantLacks, hidesGroups } from '../../../base/http/grant-scopes.ts';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { dayRange } from '../day-range.ts';
import type { AccountFilter } from './channels.ts';
import { emptySummary, readSummary } from './read.ts';
import { summaryRoute } from './schema.ts';

type SummaryQuery = z.output<typeof summaryRoute.query>;

function accountFilter(query: SummaryQuery, scope: AccessScope | null): AccountFilter | 'unknown' {
  const channelId =
    query.channel === undefined ? undefined : decodePublicId('socialAccount', query.channel);
  const brand = brandFilter(query.brand);
  const group = groupFilter(query.group);
  if (channelId === null || brand === 'unknown' || group === 'unknown') return 'unknown';
  return { scope, channelId, brand, groupId: group?.groupId };
}

export function bindSummary(): BoundRoute {
  return bindRoute(summaryRoute, async ({ params, query }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const decision = ctx.authorize('analytics:read', { workspaceId });
    if (query.group !== undefined && hidesGroups(ctx.principal)) throw denyError('scope_missing');
    const range = dayRange({ from: query.from, to: query.to }, ctx.now);
    const filter = accountFilter(query, decision.kind === 'allow_scoped' ? decision.scope : null);
    if (filter === 'unknown') return { body: emptySummary(range) };
    const showPosts = !grantLacks(ctx.principal, 'posts:read');
    const body = await ctx.tenant((trx) =>
      readSummary(trx, { workspaceId, range, filter, showPosts }),
    );
    return { body };
  });
}
