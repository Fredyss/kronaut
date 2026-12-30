import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { type BrandImageRequest, type MediaStore, readObject } from '@kronaut/media';
import { HttpError } from '../../../base/http/errors.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import type { Look } from '../../../steps/brands/style/dto.ts';
import { savedLook, unsavedLook } from '../../../steps/brands/style/look.ts';
import type { ImageContent } from './dto.ts';
import { refused } from './problems.ts';

export interface Asked {
  readonly workspaceId: string;
  readonly content: ImageContent;
  readonly look?: Look | undefined;
}

export interface Gathered {
  readonly brand: { readonly id: string; readonly slug: string };
  readonly styleVersion: number;
  readonly photoId: string | null;
  readonly request: BrandImageRequest;
}

async function activeBrand(trx: TenantDb, workspaceId: string, brandId: string) {
  const id = decodePublicId('brand', brandId);
  const row =
    id === null
      ? undefined
      : await trx
          .selectFrom('brands')
          .select(['id', 'slug', 'archived_at'])
          .where('workspace_id', '=', workspaceId)
          .where('id', '=', id)
          .executeTakeFirst();
  if (row === undefined) throw new HttpError('not_found', 'Brand not found.');
  if (row.archived_at !== null) {
    throw new HttpError('brand_archived', 'An archived brand makes no images.');
  }
  return { id: row.id, slug: row.slug };
}

async function usableLook(
  trx: TenantDb,
  store: MediaStore,
  ref: { readonly workspaceId: string; readonly brandId: string },
  layout: string,
) {
  const saved = await savedLook(trx, store, ref);
  if (saved === null) throw refused({ path: 'body.brandId', code: 'style_missing' });
  if (!saved.layouts.includes(layout)) {
    throw refused({ path: 'body.layout', code: 'layout_not_used' });
  }
  return saved;
}

async function photoOf(trx: TenantDb, workspaceId: string, photoId: string | undefined) {
  if (photoId === undefined) return null;
  const id = decodePublicId('media', photoId);
  const row =
    id === null
      ? undefined
      : await trx
          .selectFrom('media_assets')
          .select(['id', 'storage_key', ...ORIGINAL_COLUMNS])
          .where('workspace_id', '=', workspaceId)
          .where('id', '=', id)
          .where('kind', '=', 'image')
          .where('in_library', '=', true)
          .where('deleted_at', 'is', null)
          .executeTakeFirst();
  if (row === undefined || originalOf(row) !== 'stored') {
    throw refused({ path: 'body.photoId', code: 'photo_unknown' });
  }
  return row;
}

export async function gather(
  trx: TenantDb,
  store: MediaStore,
  { workspaceId, content, look }: Asked,
): Promise<Gathered> {
  const { brandId, photoId, layout, format, background, texts } = content;
  const brand = await activeBrand(trx, workspaceId, brandId);
  const ref = { workspaceId, brandId: brand.id };
  const source =
    look === undefined
      ? await usableLook(trx, store, ref, layout)
      : { version: 0, look: await unsavedLook(trx, store, ref, look) };
  const photo = await photoOf(trx, workspaceId, photoId);
  return {
    brand,
    styleVersion: source.version,
    photoId: photo?.id ?? null,
    request: {
      layout,
      format,
      background,
      texts,
      look: source.look,
      photo: photo === null ? null : await readObject(store, photo.storage_key),
    },
  };
}
