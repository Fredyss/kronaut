import { defineRoute } from '@kronaut/contract';
import { decodePublicId, type IdKind } from '@kronaut/core';
import { MEDIA_IMAGE_MAX_BYTES, type MediaStore } from '@kronaut/media';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { createTurns, type TurnLimits } from '../../base/http/turns.ts';
import type { MediaSigner } from './access.ts';
import { type MediaAssetDto, MediaAssetSchema } from './dto.ts';
import { MediaError } from './errors.ts';
import { ingestImage, prepareImage } from './ingest.ts';
import { markAiGenerated } from './library/mark-ai.ts';
import { recorderOf } from './media-audit.ts';
import { findPlayableAsset, PlayableAssetSchema } from './preview.ts';
import { hasConverted } from './same-file.ts';

export const MEDIA_UPLOAD_ROUTE_ID = 'media.upload';
export const MEDIA_UPLOAD_BODY_LIMIT = 12 * 1024 * 1024;

const BASE64_MAX_LENGTH = Math.ceil(MEDIA_IMAGE_MAX_BYTES / 3) * 4;

const UPLOADS_AT_ONCE: TurnLimits = { total: 4, perWorkspace: 2 };

export const FilenameSchema = z
  .string()
  .min(1)
  .max(255)
  .regex(/^\P{Cc}*$/u);

export const mediaUploadRoute = defineRoute({
  id: MEDIA_UPLOAD_ROUTE_ID,
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/media',
  auth: ['session', 'grant'],
  action: 'media:write',
  params: z.object({ workspaceId: z.string() }),
  body: z.object({
    filename: FilenameSchema.optional(),
    dataBase64: z.base64().min(1).max(BASE64_MAX_LENGTH),
    aiGenerated: z.boolean().optional(),
  }),
  response: MediaAssetSchema,
  status: 201,
  idempotency: true,
  summary: 'Upload an image',
  description:
    "Accepts JPEG, PNG or WebP up to 8 MiB; metadata is stripped before storage. The stored image is encoded anew and is at most 8 MiB too: a lower quality is used where needed, and 413 `payload_too_large` is the answer if that isn't enough. `aiGenerated: true` marks the image as AI-generated; uploading the same image again never clears the mark. At most two images per workspace are processed at once; past that, or while the server is busy, the answer is 503 `unavailable` with `Retry-After` and the same request can be sent again.",
  tags: ['media'],
});

export const mediaGetRoute = defineRoute({
  id: 'media.get',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/media/:mediaId',
  auth: ['session', 'grant'],
  action: 'media:read',
  params: z.object({ workspaceId: z.string(), mediaId: z.string() }),
  response: PlayableAssetSchema,
  summary: 'Get a media asset',
  description:
    "previewUrl is a signed URL of the image, or of a video's poster; playUrl is one of the video file. Both are valid for an hour.",
  tags: ['media'],
});

export const mediaMarkAiRoute = defineRoute({
  id: 'media.mark_ai',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/media/:mediaId/ai-generated',
  auth: ['session', 'grant'],
  action: 'media:write',
  params: z.object({ workspaceId: z.string(), mediaId: z.string() }),
  response: MediaAssetSchema,
  summary: 'Mark a media asset as AI-generated',
  description:
    'An upload or an API key never removes the mark. Only a member can clear it, in the media library, and never for media that an API key or agent uploaded or marked.',
  tags: ['media'],
});

export interface MediaRouteDeps {
  readonly store: MediaStore;
  readonly signer: MediaSigner;
  readonly clock: () => Temporal.Instant;
}

export function internalId(kind: IdKind, value: string): string {
  const id = decodePublicId(kind, value);
  if (id === null) throw new MediaError('not_found', 'not found');
  return id;
}

async function storeUpload(
  { store }: MediaRouteDeps,
  ctx: RequestContext,
  workspaceId: string,
  body: z.output<typeof mediaUploadRoute.body>,
): Promise<MediaAssetDto> {
  const input = {
    bytes: Buffer.from(body.dataBase64, 'base64'),
    ...(body.filename === undefined ? {} : { filename: body.filename }),
  };
  const prepared = await prepareImage(input, (sha256) =>
    ctx.tenant((trx) => hasConverted(trx, { workspaceId, kind: 'image' }, sha256), 'read'),
  );
  const aiGenerated = body.aiGenerated ?? false;
  return await ctx.tenant(async (trx) => {
    const recorder = await recorderOf(trx, workspaceId, ctx);
    return await ingestImage(trx, store, { workspaceId, aiGenerated, recorder }, prepared);
  });
}

export function mediaRoutes(deps: MediaRouteDeps): BoundRoute[] {
  const uploadTurn = createTurns(UPLOADS_AT_ONCE);
  return [
    bindRoute(mediaUploadRoute, async ({ params, body }, ctx) => {
      const workspaceId = internalId('workspace', params.workspaceId);
      ctx.authorize('media:write', { workspaceId });
      const asset = await uploadTurn(workspaceId, () => storeUpload(deps, ctx, workspaceId, body));
      return { status: 201, body: asset };
    }),
    bindRoute(mediaGetRoute, async ({ params }, ctx) => {
      const workspaceId = internalId('workspace', params.workspaceId);
      const mediaId = internalId('media', params.mediaId);
      // Media carries no brand, location or account, so a scoped read has nothing to filter on.
      ctx
        .readScope('media:read', workspaceId)
        .refuse(
          () => new MediaError('forbidden', 'media is not available to restricted principals'),
        );
      const asset = await ctx.tenant((trx) =>
        findPlayableAsset(trx, deps.signer, workspaceId, mediaId),
      );
      return { body: asset };
    }),
    bindRoute(mediaMarkAiRoute, async ({ params }, ctx) => {
      const workspaceId = internalId('workspace', params.workspaceId);
      const mediaId = internalId('media', params.mediaId);
      ctx.authorize('media:write', { workspaceId });
      const asset = await ctx.tenant((trx) => markAiGenerated(trx, ctx, { workspaceId, mediaId }));
      return { body: asset };
    }),
  ];
}
