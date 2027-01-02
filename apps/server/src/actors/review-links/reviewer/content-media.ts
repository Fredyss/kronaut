import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { type CoverUse, CoverUseSchema } from '../../../base/providers/channel-rules.ts';
import { OriginalSchema } from '../../../records/original-availability/original.ts';
import type { AssetPreviews } from '../../media/preview.ts';

export const REVIEW_MEDIA_TTL_SECONDS = 600;

const ReviewCoverSchema = z.object({
  id: z.string(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  previewUrl: z.url().nullable(),
  use: CoverUseSchema,
});

export const ReviewMediaSchema = z.object({
  id: z.string(),
  kind: z.enum(['image', 'video']),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  altText: z.string().nullable(),
  previewUrl: z.url().nullable(),
  original: OriginalSchema,
  playUrl: z
    .url()
    .nullable()
    .describe('A video file the page can play, while its original is kept; null for an image.'),
  cover: ReviewCoverSchema.nullable().describe(
    'The picture people see before they play the video; an approval covers it with the text.',
  ),
});

export type ReviewMedia = z.input<typeof ReviewMediaSchema>;
type StoredCover = Omit<z.input<typeof ReviewCoverSchema>, 'use'>;
export type StoredMedia = Omit<ReviewMedia, 'cover'> & {
  readonly cover: StoredCover | null;
  readonly durationMs: number | null;
};

export function shownOn(
  media: readonly StoredMedia[],
  use: (video: StoredMedia) => CoverUse,
): ReviewMedia[] {
  return media.map((stored) => {
    const { durationMs: _, cover, ...one } = stored;
    return { ...one, cover: cover === null ? null : { ...cover, use: use(stored) } };
  });
}

function coverOf(id: string | null, found: Awaited<ReturnType<AssetPreviews['find']>>) {
  if (id === null) return null;
  const { width = null, height = null, previewUrl = null } = found.get(id) ?? {};
  return { id: encodePublicId('media', id), width, height, previewUrl };
}

export async function loadItemMedia(
  trx: TenantDb,
  previews: AssetPreviews,
  workspaceId: string,
  items: readonly { readonly id: string }[],
): Promise<Map<string, StoredMedia[]>> {
  if (items.length === 0) return new Map();
  const links = await trx
    .selectFrom('item_media')
    .select(['item_id', 'media_asset_id', 'alt_text', 'cover_asset_id'])
    .where('workspace_id', '=', workspaceId)
    .where(
      'item_id',
      'in',
      items.map((item) => item.id),
    )
    .orderBy('position')
    .execute();
  if (links.length === 0) return new Map();
  const assetIds = [
    ...new Set(links.flatMap((link) => [link.media_asset_id, link.cover_asset_id ?? []].flat())),
  ];
  const found = await previews.find(trx, workspaceId, assetIds, REVIEW_MEDIA_TTL_SECONDS);
  const byItem = new Map<string, StoredMedia[]>();
  for (const link of links) {
    const asset = found.get(link.media_asset_id);
    if (asset === undefined) continue;
    const list = byItem.get(link.item_id) ?? [];
    list.push({
      id: encodePublicId('media', link.media_asset_id),
      kind: asset.kind,
      width: asset.width,
      height: asset.height,
      durationMs: asset.durationMs,
      altText: link.alt_text,
      previewUrl: asset.previewUrl,
      original: asset.original,
      playUrl: asset.playUrl,
      cover: coverOf(link.cover_asset_id, found),
    });
    byItem.set(link.item_id, list);
  }
  return byItem;
}
