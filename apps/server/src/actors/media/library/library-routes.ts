import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import type { MediaSigner } from '../access.ts';
import { ALT_TEXT_MAX, findMediaAsset } from '../dto.ts';
import { MediaError } from '../errors.ts';
import { findLibraryAsset, LibraryAssetSchema } from '../preview.ts';
import { internalId } from '../routes.ts';
import { ASSET_PARAMS, ASSET_PATH, assetTarget, readable } from './asset-params.ts';
import { downloadRoute } from './download.ts';
import {
  LIBRARY_DEFAULT_LIMIT,
  LIBRARY_MAX_LIMIT,
  LibraryPageSchema,
  libraryFilter,
  listLibrary,
  USAGE_MAX_POSTS,
  UsageSchema,
  usageOf,
} from './library.ts';
import { clearAiGenerated, normalizeAltText, softDelete, updateAltText } from './library-edit.ts';

const WORKSPACE = z.object({ workspaceId: z.string() });

export const mediaListRoute = defineRoute({
  id: 'media.list',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/media',
  auth: ['session', 'grant'],
  action: 'media:read',
  params: WORKSPACE,
  query: z.object({
    kind: z.enum(['image', 'video']).optional(),
    cursor: z.string().optional(),
    limit: z.string().optional(),
  }),
  response: LibraryPageSchema,
  summary: 'List the media library',
  description: `The workspace's library assets that are ready or processing, not deleted and not a duplicate, newest first, optionally of one kind (image or video). limit 1–${LIBRARY_MAX_LIMIT}, default ${LIBRARY_DEFAULT_LIMIT}; pass nextCursor as cursor for the next page. usageCount is the number of posts that use the asset; brandImage says that it was made from a layout, so brand_images.get can read how; previewUrl is a signed URL of the image, or of a video's poster, valid for an hour.`,
  tags: ['media'],
});

export const mediaUsageRoute = defineRoute({
  id: 'media.usage',
  method: 'GET',
  path: `${ASSET_PATH}/usage`,
  auth: ['session', 'grant'],
  action: 'media:read',
  params: ASSET_PARAMS,
  response: UsageSchema,
  summary: 'List the posts that use a media asset',
  description: `At most ${USAGE_MAX_POSTS} posts, newest first. Needs posts:read as well; refused for a scoped caller.`,
  tags: ['media'],
});

const mediaUpdateRoute = defineRoute({
  id: 'media.update',
  method: 'PATCH',
  path: ASSET_PATH,
  auth: ['session', 'grant'],
  action: 'media:write',
  params: ASSET_PARAMS,
  body: z.object({
    altText: z
      .string()
      .max(4 * ALT_TEXT_MAX)
      .nullable()
      .optional(),
  }),
  response: LibraryAssetSchema,
  summary: 'Update a media asset',
  description: `Sets the default alt text (trimmed, at most ${ALT_TEXT_MAX} characters; empty or null clears it). Alt text already copied into a post doesn't change.`,
  tags: ['media'],
});

export const mediaClearAiRoute = defineRoute({
  id: 'media.clear_ai',
  method: 'DELETE',
  path: `${ASSET_PATH}/ai-generated`,
  auth: 'session',
  action: 'media:write',
  params: ASSET_PARAMS,
  response: LibraryAssetSchema,
  summary: 'Remove the AI-generated mark',
  description:
    'Members only. Refused with 409 when the asset is not marked, or when an API key or agent uploaded or marked it.',
  tags: ['media'],
});

const mediaDeleteRoute = defineRoute({
  id: 'media.delete',
  method: 'DELETE',
  path: ASSET_PATH,
  auth: 'session',
  action: 'media:write',
  params: ASSET_PARAMS,
  response: z.undefined(),
  status: 204,
  summary: 'Delete a media asset',
  description:
    'Refused with 409 media_in_use while a post that is not deleted uses the asset. The files are removed 30 days later.',
  tags: ['media'],
});

export interface LibraryRouteDeps {
  readonly signer: MediaSigner;
}

export function libraryRoutes({ signer }: LibraryRouteDeps): BoundRoute[] {
  return [
    bindRoute(mediaListRoute, async ({ params, query }, ctx) => {
      const workspaceId = internalId('workspace', params.workspaceId);
      readable(ctx, workspaceId);
      const filter = libraryFilter(query);
      return { body: await ctx.tenant((trx) => listLibrary(trx, { signer, workspaceId }, filter)) };
    }),
    bindRoute(mediaUsageRoute, async ({ params }, ctx) => {
      const { workspaceId, mediaId } = assetTarget(params);
      readable(ctx, workspaceId);
      // The usage list shows post titles and text, so it needs post read access as well.
      ctx
        .readScope('posts:read', workspaceId)
        .refuse(
          () => new MediaError('forbidden', 'post usage is not available to restricted principals'),
        );
      const usage = await ctx.tenant(async (trx) => {
        if ((await findMediaAsset(trx, workspaceId, mediaId)) === null) {
          throw new MediaError('not_found', 'media asset not found');
        }
        return await usageOf(trx, workspaceId, mediaId);
      });
      return { body: usage };
    }),
    bindRoute(mediaUpdateRoute, async ({ params, body }, ctx) => {
      const asset = assetTarget(params);
      ctx.authorize('media:write', { workspaceId: asset.workspaceId });
      const { altText } = body;
      const normalized = altText === undefined ? undefined : normalizeAltText(altText);
      const updated = await ctx.tenant(async (trx) => {
        await updateAltText(trx, ctx, asset, normalized);
        return await findLibraryAsset(trx, signer, asset.workspaceId, asset.mediaId);
      });
      return { body: updated };
    }),
    downloadRoute(signer),
    bindRoute(mediaClearAiRoute, async ({ params }, ctx) => {
      const asset = assetTarget(params);
      ctx.authorize('media:write', { workspaceId: asset.workspaceId });
      const cleared = await ctx.tenant(async (trx) => {
        await clearAiGenerated(trx, ctx, asset);
        return await findLibraryAsset(trx, signer, asset.workspaceId, asset.mediaId);
      });
      return { body: cleared };
    }),
    bindRoute(mediaDeleteRoute, async ({ params }, ctx) => {
      const asset = assetTarget(params);
      ctx.authorize('media:write', { workspaceId: asset.workspaceId });
      await ctx.tenant((trx) => softDelete(trx, ctx, asset));
      return { body: undefined };
    }),
  ];
}
