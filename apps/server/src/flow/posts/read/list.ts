import { storedDoc } from '@kronaut/compose';
import { defineRoute } from '@kronaut/contract';
import { type AccessScope, decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import {
  brandFilter,
  excerptOf,
  groupFilter,
  loadMains,
} from '../../../access/post-access/reads.ts';
import { denyError } from '../../../base/http/errors.ts';
import { hidesGroups } from '../../../base/http/grant-scopes.ts';
import { pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { iso, plainLocal } from '../../../base/http/time.ts';
import { loadPostTags, type PostTagRow, tagFields } from '../../../steps/tags/read.ts';
import type { MediaPreviews } from '../deps.ts';
import { loadAsks } from './asked.ts';
import { type CoverResult, loadCoverResults } from './cover-result.ts';
import { nextPartAt } from './destinations-read.ts';
import { type PostSummaryDto, PostSummarySchema } from './dto.ts';
import { LIST_DEFAULT_LIMIT, type ListFilter, ListQuery, listFilter } from './list-filter.ts';
import { loadPosts, type PostRow, RANGE_MAX_POSTS } from './list-query.ts';
import { loadThumbnails, type Thumbnail } from './thumbnail.ts';

const postListRoute = defineRoute({
  id: 'posts.list',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/posts',
  auth: ['session', 'grant'],
  action: 'posts:read',
  params: z.object({ workspaceId: z.string() }),
  query: ListQuery,
  response: z.object({ items: z.array(PostSummarySchema), truncated: z.boolean() }),
  summary: 'List posts',
  description: `Either the posts with a destination scheduled in [from, to) (ISO instants, at most 42 days apart; at most ${RANGE_MAX_POSTS} posts), or with unscheduled=true the posts with no scheduled destination, newest first (limit 1–100, default ${LIST_DEFAULT_LIMIT}). With waiting=true and no range, the posts with an open approval request, soonest time asked for first and those that ask for none last (same limit); waiting=for_me keeps only those the signed-in member can still decide, so it is empty for a key. With waiting=true, a range also holds the posts whose approvalRequest, open or approved but not scheduled, asks for a time in it: their destinations have no scheduledAt yet. With tag, only the posts that have that tag; an unknown tag gives an empty list. With brand, only the posts with a destination on a channel of that brand, or with none on a channel without a brand; an unknown brand gives an empty list. With group, only the posts with a destination that is live or not canceled on a channel that is in that group now; an unknown group gives an empty list, and a key without groups:read gets 403. Filters combine. thumbnail is the first media of the main text for a member who may read the media library, else null; its url is signed and works for 30 to 60 minutes.`,
  tags: ['posts'],
});

type MainRow = Awaited<ReturnType<typeof loadMains>>[number];

async function loadDestinations(trx: TenantDb, workspaceId: string, ids: readonly string[]) {
  return await trx
    .selectFrom('post_destinations')
    .select([
      'id',
      'post_id',
      'social_account_id',
      'provider',
      'publish_type',
      'state',
      'scheduled_at',
      'published_at',
      'run_at',
      'remote_url',
      'last_error_code',
      'standing_approval_id',
    ])
    .select((eb) =>
      eb
        .exists(
          eb
            .selectFrom('post_variants as v')
            .select('v.id')
            .whereRef('v.workspace_id', '=', 'post_destinations.workspace_id')
            .whereRef('v.id', '=', 'post_destinations.variant_id')
            .where('v.is_default', '=', false),
        )
        .as('customized'),
    )
    .where('workspace_id', '=', workspaceId)
    .where('post_id', 'in', ids)
    .orderBy('created_at')
    .orderBy('id')
    .execute();
}

type DestinationRow = Awaited<ReturnType<typeof loadDestinations>>[number];

interface SummaryParts {
  readonly main: MainRow | undefined;
  readonly destinations: readonly DestinationRow[];
  readonly covers: ReadonlyMap<string, CoverResult>;
  readonly tags: readonly PostTagRow[];
  readonly thumbnail: Thumbnail | null;
  readonly ask: PostSummaryDto['approvalRequest'];
}

function summaryOf(
  post: PostRow,
  { main, destinations, covers, tags, thumbnail, ask }: SummaryParts,
): PostSummaryDto {
  return PostSummarySchema.parse({
    id: encodePublicId('post', post.id),
    version: post.version,
    title: post.title,
    publishSummary: post.publish_summary,
    scheduleMode: post.schedule_mode,
    scheduleLocal: plainLocal(post.schedule_local),
    scheduleTz: post.schedule_tz,
    tags: tags.map(tagFields),
    updatedAt: iso(post.updated_at),
    excerpt: main === undefined ? '' : excerptOf(storedDoc(main.doc)),
    mediaCount: Number(main?.media_count ?? 0),
    thumbnail,
    approvalRequest: ask,
    destinations: destinations.map((d) => ({
      id: encodePublicId('destination', d.id),
      accountId: encodePublicId('socialAccount', d.social_account_id),
      provider: d.provider,
      publishType: d.publish_type,
      state: d.state,
      scheduledAt: iso(d.scheduled_at),
      publishedAt: iso(d.published_at),
      nextPartAt: iso(nextPartAt(d)),
      coverResult: covers.get(d.id) ?? null,
      remoteUrl: d.remote_url,
      lastErrorCode: d.last_error_code,
      customized: Boolean(d.customized),
      standingApprovalId:
        d.standing_approval_id === null
          ? null
          : encodePublicId('standingApproval', d.standing_approval_id),
    })),
  });
}

interface Reader {
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly previews: MediaPreviews | null;
  readonly now: Temporal.Instant;
  readonly decider: string | null;
}

async function listPosts(
  trx: TenantDb,
  { workspaceId, scope, previews, now, decider }: Reader,
  filter: ListFilter,
): Promise<{ items: PostSummaryDto[]; truncated: boolean }> {
  const tagId = filter.tag === undefined ? undefined : decodePublicId('tag', filter.tag);
  const brand = brandFilter(filter.brand);
  const group = groupFilter(filter.group);
  if (tagId === null || brand === 'unknown' || group === 'unknown') {
    return { items: [], truncated: false };
  }
  const matching = { workspaceId, scope, tagId, brand, group, decider };
  const { rows, max } = await loadPosts(trx, matching, filter);
  const posts = rows.slice(0, max);
  if (posts.length === 0) return { items: [], truncated: false };
  const ids = posts.map((post) => post.id);

  const items = await loadMains(trx, workspaceId, ids);
  const destinations = await loadDestinations(trx, workspaceId, ids);
  const destinationIds = destinations.map((d) => d.id);
  const covers = await loadCoverResults(trx, workspaceId, destinationIds);
  const tagsOf = await loadPostTags(trx, workspaceId, ids);
  const askOf = await loadAsks(trx, workspaceId, ids);
  const thumbnailOf =
    previews === null
      ? new Map<string, Thumbnail>()
      : await loadThumbnails(trx, previews, { workspaceId, items, now });

  const mainOf = new Map(items.map((item) => [item.post_id, item]));
  const destinationsOf = Map.groupBy(destinations, (d) => d.post_id);
  return {
    truncated: rows.length > max,
    items: posts.map((post) =>
      summaryOf(post, {
        main: mainOf.get(post.id),
        destinations: destinationsOf.get(post.id) ?? [],
        covers,
        tags: tagsOf.get(post.id) ?? [],
        thumbnail: thumbnailOf.get(post.id) ?? null,
        ask: askOf.get(post.id) ?? null,
      }),
    ),
  };
}

// Media carries no brand or account, so a restricted member may not read it; a key asks for it through media.list.
function seesMedia(ctx: RequestContext, workspaceId: string): boolean {
  if (ctx.principal?.kind !== 'user') return false;
  return ctx.readScope('media:read', workspaceId).filter() === null;
}

function deciderOf({ principal }: RequestContext): string | null {
  return principal?.kind === 'user' && principal.canApprove ? principal.userId : null;
}

export function listRoutes(previews: MediaPreviews): BoundRoute[] {
  return [
    bindRoute(postListRoute, async ({ params, query }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = ctx.readScope('posts:read', workspaceId).filter();
      const filter = listFilter(query);
      if (filter.group !== undefined && hidesGroups(ctx.principal))
        throw denyError('scope_missing');
      const reader = {
        workspaceId,
        scope,
        previews: seesMedia(ctx, workspaceId) ? previews : null,
        now: ctx.now,
        decider: deciderOf(ctx),
      };
      const body = await ctx.tenant((trx) => listPosts(trx, reader, filter));
      return { body };
    }),
  ];
}
