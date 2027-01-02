import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { destinationRows, type PostRef } from '../../../access/post-access/locks.ts';
import { postUnits } from '../../../access/post-access/units.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { PostParams, pathId } from '../../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { draftItems } from '../../../records/frozen-content/snapshot.ts';
import {
  damagedAmong,
  markedOriginals,
} from '../../../records/original-availability/stored-files.ts';
import { mediaOfPost } from '../../../records/original-availability/use.ts';
import type { PostRouteDeps } from '../deps.ts';
import { type Inspection, inspect } from './preflight.ts';
import { draftTargets, freezeTarget } from './targets.ts';

const PreflightSchema = z.object({
  postId: z.string(),
  version: z.number().int().positive(),
  issues: z.array(z.object({ path: z.string(), code: z.string() })),
  destinations: z.array(
    z.object({
      id: z.string(),
      accountId: z.string(),
      provider: z.string(),
      publishType: z.string(),
      items: z.array(
        z.object({
          role: z.enum(['main', 'thread', 'comment']),
          text: z.string(),
          mediaCount: z.number().int().nonnegative(),
          delayMinutes: z.number().int().positive().nullable(),
        }),
      ),
    }),
  ),
});

const postPreflightRoute = defineRoute({
  id: 'posts.preflight',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/posts/:postId/preflight',
  auth: ['session', 'grant'],
  action: 'posts:read',
  params: PostParams,
  response: PreflightSchema,
  summary: "Check a post's draft destinations without freezing them",
  description:
    "Runs the preflight that requesting approval and scheduling run, on every draft destination, and changes nothing in the post. issues has the paths and codes of a 422 preflight_failed; empty means the draft passes. Each destination shows its text as it would be sent, with the channel's signature and before links are shortened. When a destination's provider is unavailable or its settings are invalid, only those issues come back and destinations is empty. 409 when the post has no draft destination.",
  tags: ['posts'],
});

async function readablePost(trx: TenantDb, ctx: RequestContext, { workspaceId, postId }: PostRef) {
  const row = await trx
    .selectFrom('posts')
    .select(['id', 'version', 'brand_id', 'location_id'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', postId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
  if (row === undefined) throw new HttpError('not_found', 'Post not found.');
  const units = await postUnits(trx, workspaceId, row);
  ctx.authorize('posts:read', { workspaceId, postId, units });
  return row;
}

async function damagedOf(
  ctx: RequestContext,
  { store }: PostRouteDeps,
  ref: PostRef,
): Promise<ReadonlySet<string>> {
  const { workspaceId } = ref;
  const marked = await ctx.tenant(async (trx) => {
    await readablePost(trx, ctx, ref);
    return await markedOriginals(trx, {
      workspaceId,
      mediaIds: [...(await mediaOfPost(trx, ref))],
    });
  });
  return await damagedAmong(ctx, store, { workspaceId, marked });
}

function previews(inspection: Inspection) {
  if (inspection.kind === 'blocked') return [];
  return inspection.checked.map(({ p, resolved }) => ({
    id: encodePublicId('destination', p.target.id),
    accountId: encodePublicId('socialAccount', p.target.socialAccountId),
    provider: p.target.provider,
    publishType: p.target.publishType,
    items: draftItems(resolved).map((item, index) => ({
      role: item.role,
      text: item.text,
      mediaCount: item.media.length,
      delayMinutes: resolved.items[index]?.delayMinutes ?? null,
    })),
  }));
}

export function preflightRoutes(deps: PostRouteDeps): BoundRoute[] {
  return [
    bindRoute(postPreflightRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const postId = pathId('post', params.postId);
      const damaged = await damagedOf(ctx, deps, { workspaceId, postId });
      const body = await ctx.tenant(async (trx) => {
        const post = await readablePost(trx, ctx, { workspaceId, postId });
        const rows = await destinationRows(trx, workspaceId, postId).execute();
        const inspection = await inspect(trx, deps.providers, {
          workspaceId,
          postId,
          postVersion: post.version,
          targets: draftTargets(rows, {}).map(freezeTarget),
          acknowledged: new Set(),
          damaged,
          reason: 'submit',
        });
        return {
          postId: encodePublicId('post', postId),
          version: post.version,
          issues: [...inspection.details],
          destinations: previews(inspection),
        };
      });
      return { body };
    }),
  ];
}
