import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { OriginalSchema } from '../../../records/original-availability/original.ts';
import type { AssetPreviews } from '../../media/preview.ts';

export const REVIEW_MEDIA_TTL_SECONDS = 600;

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
    .describe('A video file the page can play, while its original is there; null for an image.'),
});

export type ReviewMedia = z.input<typeof ReviewMediaSchema>;

export async function loadItemMedia(
  trx: TenantDb,
  previews: AssetPreviews,
  workspaceId: string,
  items: readonly { readonly id: string }[],
): Promise<Map<string, ReviewMedia[]>> {
  if (items.length === 0) return new Map();
  const links = await trx
    .selectFrom('item_media')
    .select(['item_id', 'media_asset_id', 'alt_text'])
    .where('workspace_id', '=', workspaceId)
    .where(
      'item_id',
      'in',
      items.map((item) => item.id),
    )
    .orderBy('position')
    .execute();
  if (links.length === 0) return new Map();
  const assetIds = [...new Set(links.map((link) => link.media_asset_id))];
  const found = await previews.find(trx, workspaceId, assetIds, REVIEW_MEDIA_TTL_SECONDS);
  const byItem = new Map<string, ReviewMedia[]>();
  for (const link of links) {
    const asset = found.get(link.media_asset_id);
    if (asset === undefined) continue;
    const list = byItem.get(link.item_id) ?? [];
    list.push({
      id: encodePublicId('media', link.media_asset_id),
      kind: asset.kind,
      width: asset.width,
      height: asset.height,
      altText: link.alt_text,
      previewUrl: asset.previewUrl,
      original: asset.original,
      playUrl: asset.playUrl,
    });
    byItem.set(link.item_id, list);
  }
  return byItem;
}
