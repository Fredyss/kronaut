import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { postResource } from '../../access/post-access/units.ts';
import { PostParams, pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { ClickCount } from './api.ts';

const PostLinkClicksSchema = z.object({
  links: z.array(
    z.object({
      destinationId: z.string(),
      longUrl: z.string(),
      shortUrl: z.string(),
      clicks: ClickCount.nullable(),
      readAt: z.iso.datetime().nullable(),
    }),
  ),
});

const postLinkClicksRoute = defineRoute({
  id: 'short_links.post_clicks',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/posts/:postId/short-links/clicks',
  auth: ['session', 'grant'],
  action: 'analytics:read',
  params: PostParams,
  response: PostLinkClicksSchema,
  summary: "Read the clicks on a post's short links",
  description:
    "Each short link of a published destination, with the total clicks its shortener reported and when that was read. Both are null until the first read. The total is the shortener's own count, so it can include bots and clicks from outside the post.",
  tags: ['short-links'],
});

async function readClicks(trx: TenantDb, workspaceId: string, postId: string) {
  const rows = await trx
    .selectFrom('short_links as s')
    .innerJoin('post_destinations as d', (join) =>
      join.onRef('d.workspace_id', '=', 's.workspace_id').onRef('d.id', '=', 's.destination_id'),
    )
    .select(['s.destination_id', 's.long_url', 's.short_url', 's.clicks', 's.clicks_read_at'])
    .where('s.workspace_id', '=', workspaceId)
    .where('d.post_id', '=', postId)
    .where('d.state', '=', 'published')
    .where('s.state', '=', 'ready')
    .orderBy('s.destination_id')
    .orderBy('s.created_at')
    .orderBy('s.url_sha256')
    .execute();
  return PostLinkClicksSchema.parse({
    links: rows.map((row) => ({
      destinationId: encodePublicId('destination', row.destination_id),
      longUrl: row.long_url,
      shortUrl: row.short_url,
      clicks: row.clicks === null ? null : Number(row.clicks),
      readAt: row.clicks_read_at?.toISOString() ?? null,
    })),
  });
}

export function bindPostLinkClicks(): BoundRoute {
  return bindRoute(postLinkClicksRoute, async ({ params }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const postId = pathId('post', params.postId);
    const body = await ctx.tenant(async (trx) => {
      ctx.authorize('analytics:read', await postResource(trx, workspaceId, postId));
      return await readClicks(trx, workspaceId, postId);
    });
    return { body };
  });
}
