import { defineRoute } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { fileExtension, type MediaStore } from '@kronaut/media';
import * as z from 'zod';
import { type BoundRoute, bindRoute } from '../../../base/http/request.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import {
  damagedAmong,
  markedOriginals,
} from '../../../records/original-availability/stored-files.ts';
import type { MediaSigner } from '../access.ts';
import { MediaError } from '../errors.ts';
import type { AssetTarget } from '../media-audit.ts';
import { ASSET_PARAMS, ASSET_PATH, assetTarget, readable } from './asset-params.ts';

const DOWNLOAD_TTL_SECONDS = 3600;
const STEM_MAX = 200;
const ENDING = /\.(?:jpe?g|png|webp|mp4|m4v|mov|qt|webm)$/i;

export const mediaDownloadRoute = defineRoute({
  id: 'media.download',
  method: 'GET',
  path: `${ASSET_PATH}/download`,
  auth: ['session', 'grant'],
  action: 'media:read',
  params: ASSET_PARAMS,
  response: z.object({ url: z.url() }),
  summary: 'Get a download link for a media asset',
  description:
    'A signed link to the stored file, valid for an hour, that a browser saves under its original name. The file is the converted one that Kronaut publishes; uploading it again gives the same media asset. Refused with 409 `media_cleared` when the file was deleted after publishing, with 409 `media_damaged` while it is missing, damaged, or was put back on the server and is not encrypted yet, and with 409 `conflict` until the upload is converted.',
  tags: ['media'],
});

// Drops what a file name can't hold and the invisible marks that can make an ending look like
// another one. The ending always comes from the stored type.
export function downloadName(
  originalName: string | null,
  mime: string | null,
  mediaId: string,
): string {
  const visible = (originalName ?? '').toWellFormed().replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '');
  const stem = visible.replace(ENDING, '').replace(/[\\/:*?"<>|]/g, '_');
  const short = [...stem].slice(0, STEM_MAX).join('');
  const name = short.replace(/^[.\s]+|[.\s]+$/g, '');
  return `${name === '' ? mediaId : name}${fileExtension(mime)}`;
}

export interface DownloadDeps {
  readonly store: MediaStore;
  readonly signer: MediaSigner;
}

async function storedAsset(trx: TenantDb, { workspaceId, mediaId }: AssetTarget) {
  const row = await trx
    .selectFrom('media_assets')
    .select(['storage_key', 'original_name', 'mime', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
  if (row === undefined) throw new MediaError('not_found', 'media asset not found');
  const original = originalOf(row);
  if (original === null) throw new MediaError('conflict', 'the media asset is not ready');
  if (original !== 'stored') {
    throw new MediaError('media_cleared', 'the file was deleted after publishing');
  }
  return { ...row, marked: await markedOriginals(trx, { workspaceId, mediaIds: [mediaId] }) };
}

// A link to a plain file that somebody put back leads nowhere until the daily job has encrypted it.
async function hasNoLink(store: MediaStore, key: string): Promise<boolean> {
  return (await store.formAt(key)) === 'plain' && !(await store.allowsPlain());
}

export function downloadRoute({ store, signer }: DownloadDeps): BoundRoute {
  return bindRoute(mediaDownloadRoute, async ({ params }, ctx) => {
    const asset = assetTarget(params);
    readable(ctx, asset.workspaceId);
    const { workspaceId, mediaId } = asset;
    const row = await ctx.tenant((trx) => storedAsset(trx, asset));
    const { marked, storage_key: key } = row;
    if ((await damagedAmong(ctx, store, { workspaceId, marked })).size > 0) {
      throw new MediaError('media_damaged', 'the stored file is missing or damaged');
    }
    if (await hasNoLink(store, key)) {
      throw new MediaError('media_damaged', 'the stored file is not an encrypted one');
    }
    const name = downloadName(row.original_name, row.mime, encodePublicId('media', mediaId));
    return { body: { url: signer.signDownload(key, DOWNLOAD_TTL_SECONDS, name) } };
  });
}
