import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { shownOriginal } from '../../records/original-availability/original.ts';
import { POSTER_TRANSFORM } from '../../records/original-availability/thumbnail.ts';
import type { MediaSigner } from './access.ts';
import {
  MEDIA_ASSET_COLUMNS,
  type MediaAssetRow,
  MediaAssetSchema,
  toMediaAssetDto,
} from './dto.ts';
import { MediaError } from './errors.ts';

const PREVIEW_TTL_SECONDS = 3600;

type LinkSigner = Pick<MediaSigner, 'sign'>;

export const LibraryAssetSchema = MediaAssetSchema.extend({
  previewUrl: z.url().nullable(),
});

export type LibraryAssetDto = z.output<typeof LibraryAssetSchema>;

export const PlayableAssetSchema = LibraryAssetSchema.extend({
  playUrl: z
    .url()
    .nullable()
    .describe('A video file the page can play, while its original is there; null for an image.'),
});

type PlayableAssetDto = z.output<typeof PlayableAssetSchema>;

export const PREVIEW_COLUMNS = [...MEDIA_ASSET_COLUMNS, 'storage_key'] as const;

export interface PreviewRow extends MediaAssetRow {
  readonly storage_key: string;
}

async function posterKeys(trx: TenantDb, workspaceId: string, rows: readonly PreviewRow[]) {
  const videos = rows.filter((row) => row.kind === 'video').map((row) => row.id);
  if (videos.length === 0) return new Map<string, string>();
  const posters = await trx
    .selectFrom('media_renditions')
    .select(['media_asset_id', 'storage_key'])
    .where('workspace_id', '=', workspaceId)
    .where('media_asset_id', 'in', videos)
    .where('purpose', '=', 'thumb_768')
    .where('transform_hash', '=', POSTER_TRANSFORM)
    .execute();
  return new Map(posters.map((poster) => [poster.media_asset_id, poster.storage_key]));
}

function originalKey(row: PreviewRow): string | null {
  return shownOriginal(row) === 'stored' ? row.storage_key : null;
}

export async function withPreviews(
  trx: TenantDb,
  signer: LinkSigner,
  workspaceId: string,
  rows: readonly PreviewRow[],
): Promise<LibraryAssetDto[]> {
  const posters = await posterKeys(trx, workspaceId, rows);
  return rows.map((row) => {
    const key = row.kind === 'video' ? (posters.get(row.id) ?? null) : originalKey(row);
    const previewUrl = key === null ? null : signer.sign(key, PREVIEW_TTL_SECONDS);
    return { ...toMediaAssetDto(row), previewUrl };
  });
}

function playUrlOf(signer: LinkSigner, row: PreviewRow, ttlSeconds: number): string | null {
  const key = row.kind === 'video' ? originalKey(row) : null;
  return key === null ? null : signer.sign(key, ttlSeconds);
}

export async function findPlayableAsset(
  trx: TenantDb,
  signer: MediaSigner,
  workspaceId: string,
  mediaId: string,
): Promise<PlayableAssetDto> {
  const row = await trx
    .selectFrom('media_assets')
    .select(PREVIEW_COLUMNS)
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
  if (row === undefined) throw new MediaError('not_found', 'media asset not found');
  const [asset] = await withPreviews(trx, signer, workspaceId, [row]);
  if (asset === undefined) throw new Error('preview lost its row');
  return { ...asset, playUrl: playUrlOf(signer, row, PREVIEW_TTL_SECONDS) };
}

export async function findLibraryAsset(
  trx: TenantDb,
  signer: MediaSigner,
  workspaceId: string,
  mediaId: string,
): Promise<LibraryAssetDto> {
  const { playUrl: _, ...asset } = await findPlayableAsset(trx, signer, workspaceId, mediaId);
  return asset;
}

export interface AssetPreviews {
  find(
    trx: TenantDb,
    workspaceId: string,
    assetIds: readonly string[],
    ttlSeconds: number,
  ): Promise<Map<string, PlayableAssetDto>>;
}

export function assetPreviews(signer: MediaSigner): AssetPreviews {
  return {
    async find(trx, workspaceId, assetIds, ttlSeconds) {
      if (assetIds.length === 0) return new Map();
      const rows = await trx
        .selectFrom('media_assets')
        .select(PREVIEW_COLUMNS)
        .where('workspace_id', '=', workspaceId)
        .where('id', 'in', assetIds)
        .execute();
      const short: LinkSigner = { sign: (key) => signer.sign(key, ttlSeconds) };
      const assets = await withPreviews(trx, short, workspaceId, rows);
      return new Map(
        rows.flatMap((row, index) => {
          const asset = assets[index];
          if (asset === undefined) return [];
          return [[row.id, { ...asset, playUrl: playUrlOf(short, row, ttlSeconds) }] as const];
        }),
      );
    },
  };
}
