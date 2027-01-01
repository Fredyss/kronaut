import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import { WAIT_AGAIN } from '../../../records/original-availability/wait.ts';
import type { MediaSigner } from '../access.ts';
import { MediaError } from '../errors.ts';
import { type AssetTarget, auditMedia } from '../media-audit.ts';
import { findLibraryAsset, LibraryAssetSchema } from '../preview.ts';
import { ASSET_PARAMS, ASSET_PATH, assetTarget } from './asset-params.ts';
import { lockToEdit } from './library-edit.ts';

const KEEP_PATH = `${ASSET_PATH}/keep`;

const mediaKeepRoute = defineRoute({
  id: 'media.keep',
  method: 'POST',
  path: KEEP_PATH,
  auth: ['session', 'grant'],
  action: 'media:write',
  params: ASSET_PARAMS,
  response: LibraryAssetSchema,
  summary: 'Keep the file of a video',
  description:
    'A kept video is left out when the workspace deletes the files of published videos. Keeping one that is kept changes nothing. Refused with 409 `media_cleared` when its file was deleted already, and with 409 `conflict` for an image and until the upload is converted.',
  tags: ['media'],
});

const mediaUnkeepRoute = defineRoute({
  id: 'media.unkeep',
  method: 'DELETE',
  path: KEEP_PATH,
  auth: 'session',
  action: 'media:write',
  params: ASSET_PARAMS,
  response: LibraryAssetSchema,
  summary: 'Stop keeping the file of a video',
  description:
    'If the workspace deletes the files of published videos, the wait for this one starts from the beginning. Members only. Refused like keeping it.',
  tags: ['media'],
});

async function setKept(
  trx: TenantDb,
  ctx: RequestContext,
  target: AssetTarget,
  kept: boolean,
): Promise<void> {
  await lockToEdit(trx, target);
  const row = await trx
    .selectFrom('media_assets')
    .select(['kind', 'kept_at', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', target.workspaceId)
    .where('id', '=', target.mediaId)
    .executeTakeFirstOrThrow();
  if (row.kind !== 'video') throw new MediaError('conflict', 'only a video can be kept');
  const original = originalOf(row);
  if (original === null) throw new MediaError('conflict', 'the upload is still being converted');
  if (original === 'cleared') {
    throw new MediaError('media_cleared', 'the file was deleted after publishing');
  }
  if ((row.kept_at !== null) === kept) return;
  await trx
    .updateTable('media_assets')
    .set({ ...WAIT_AGAIN, kept_at: kept ? sql<Date>`now()` : null, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', target.workspaceId)
    .where('id', '=', target.mediaId)
    .execute();
  await auditMedia(trx, ctx, target, kept ? 'media.kept' : 'media.unkept');
}

export function keepRoutes(signer: MediaSigner): BoundRoute[] {
  const answer = async (ctx: RequestContext, asset: AssetTarget, kept: boolean) => {
    ctx.authorize('media:write', { workspaceId: asset.workspaceId });
    const body = await ctx.tenant(async (trx) => {
      await setKept(trx, ctx, asset, kept);
      return await findLibraryAsset(trx, signer, asset.workspaceId, asset.mediaId);
    });
    return { body };
  };
  return [
    bindRoute(mediaKeepRoute, ({ params }, ctx) => answer(ctx, assetTarget(params), true)),
    bindRoute(mediaUnkeepRoute, ({ params }, ctx) => answer(ctx, assetTarget(params), false)),
  ];
}
