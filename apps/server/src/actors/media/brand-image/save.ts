import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { type BrandImage, type MediaStore, storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import type { RequestContext } from '../../../base/http/request.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { ALT_TEXT_MAX, type MediaAssetDto } from '../dto.ts';
import { drawnImage, ingestImage } from '../ingest.ts';
import { recorderOf, recordMedia } from '../media-audit.ts';
import { internalId } from '../routes.ts';
import type { Gathered } from './gather.ts';
import { refused } from './problems.ts';

const ENDS_SENTENCE = /[.!?…:]$/u;

export interface SaveInput {
  readonly workspaceId: string;
  readonly store: MediaStore;
  readonly gathered: Gathered;
  readonly basedOn: string | undefined;
}

async function wordsOf(trx: TenantDb, workspaceId: string, basedOn: string | undefined) {
  if (basedOn === undefined) return { agent_words: false, words_grant_id: null };
  const id = decodePublicId('media', basedOn);
  const row =
    id === null
      ? undefined
      : await trx
          .selectFrom('brand_images')
          .select(['agent_words', 'words_grant_id'])
          .where('workspace_id', '=', workspaceId)
          .where('media_asset_id', '=', id)
          .executeTakeFirst();
  if (row === undefined) throw refused({ path: 'body.basedOn', code: 'image_unknown' });
  return row;
}

// Locked, so a label set on the photo meanwhile waits and then reaches the new image through its note.
async function labelOf(trx: TenantDb, workspaceId: string, photoId: string | null) {
  if (photoId === null) return { aiGenerated: false, aiLocked: false };
  const row = await trx
    .selectFrom('media_assets')
    .select(['ai_generated', 'ai_locked'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', photoId)
    .forShare()
    .executeTakeFirst();
  if (row === undefined) throw refused({ path: 'body.photoId', code: 'photo_unknown' });
  return { aiGenerated: row.ai_generated, aiLocked: row.ai_locked };
}

function altTextOf({ texts }: BrandImage): string {
  const sentences = Object.values(texts).map((text) =>
    ENDS_SENTENCE.test(text) ? text : `${text}.`,
  );
  return [...sentences.join(' ')].slice(0, ALT_TEXT_MAX).join('');
}

export async function saveImage(
  trx: TenantDb,
  ctx: RequestContext,
  { workspaceId, store, gathered, basedOn }: SaveInput,
  image: BrandImage,
): Promise<MediaAssetDto> {
  const { brand, drawing, photo, styleVersion } = gathered;
  const { layout, format } = drawing;
  const photoId = photo?.id ?? null;
  const words = await wordsOf(trx, workspaceId, basedOn);
  const prepared = drawnImage(image.bytes, `${brand.slug}-${layout}-${format}.jpg`);
  // Before the photo: a label on its video waits for the photo, and whoever has this key may wait for that label.
  await lockStorageKeys(trx, [storageKey(workspaceId, prepared.sha256)]);
  const label = await labelOf(trx, workspaceId, photoId);
  const recorder = await recorderOf(trx, workspaceId, ctx);
  const asset = await ingestImage(trx, store, { workspaceId, ...label, recorder }, prepared);
  const mediaId = internalId('media', asset.id);
  await trx
    .insertInto('brand_images')
    .values({
      workspace_id: workspaceId,
      media_asset_id: mediaId,
      brand_id: brand.id,
      style_version: styleVersion,
      layout,
      layout_version: image.layoutVersion,
      format,
      background: image.background,
      texts: JSON.stringify(image.texts),
      photo_id: photoId,
      ...words,
    })
    .onConflict((oc) =>
      oc.columns(['workspace_id', 'media_asset_id']).doUpdateSet({
        agent_words: sql<boolean>`brand_images.agent_words or excluded.agent_words`,
        words_grant_id: sql<
          string | null
        >`case when brand_images.agent_words then brand_images.words_grant_id else excluded.words_grant_id end`,
        photo_id: sql<string | null>`coalesce(brand_images.photo_id, excluded.photo_id)`,
      }),
    )
    .execute();
  await recordMedia(trx, recorder, { workspaceId, mediaId }, 'media.brand_image_made');
  if (asset.altText !== null) return asset;
  const altText = altTextOf(image);
  await trx
    .updateTable('media_assets')
    .set({ alt_text: altText, updated_at: sql<Date>`now()` })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .execute();
  return { ...asset, altText };
}
