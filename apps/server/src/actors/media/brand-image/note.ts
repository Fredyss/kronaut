import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type * as z from 'zod';
import { NoteSchema } from './dto.ts';

type Note = z.output<typeof NoteSchema>;

export async function readNote(
  trx: TenantDb,
  workspaceId: string,
  mediaId: string,
): Promise<Note | null> {
  const row = await trx
    .selectFrom('brand_images as i')
    .innerJoin('media_assets as m', (join) =>
      join.onRef('m.workspace_id', '=', 'i.workspace_id').onRef('m.id', '=', 'i.media_asset_id'),
    )
    .select([
      'i.brand_id',
      'i.style_version',
      'i.layout',
      'i.layout_version',
      'i.format',
      'i.background',
      'i.texts',
      'i.photo_id',
      'i.agent_words',
    ])
    .where('i.workspace_id', '=', workspaceId)
    .where('i.media_asset_id', '=', mediaId)
    .where('m.deleted_at', 'is', null)
    .executeTakeFirst();
  if (row === undefined) return null;
  return NoteSchema.parse({
    mediaId: encodePublicId('media', mediaId),
    brandId: encodePublicId('brand', row.brand_id),
    styleVersion: row.style_version,
    layout: row.layout,
    layoutVersion: row.layout_version,
    format: row.format,
    background: row.background,
    texts: row.texts,
    photoId: row.photo_id === null ? null : encodePublicId('media', row.photo_id),
    agentWords: row.agent_words,
  });
}
