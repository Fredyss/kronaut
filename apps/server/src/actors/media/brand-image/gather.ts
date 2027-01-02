import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { BrandImageRequest } from '@kronaut/media';
import { HttpError } from '../../../base/http/errors.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import {
  MARKED,
  readStored,
  type StoredBytes,
  type StoredFilesDeps,
} from '../../../records/original-availability/stored-files.ts';
import type { Look } from '../../../steps/brands/style/dto.ts';
import {
  readLook,
  type StoredLook,
  savedLook,
  unsavedLook,
} from '../../../steps/brands/style/look.ts';
import type { ImageContent } from './dto.ts';
import { refused } from './problems.ts';

export interface Asked {
  readonly workspaceId: string;
  readonly content: ImageContent;
  readonly look?: Look | undefined;
}

interface Photo extends StoredBytes {
  readonly id: string;
}

export interface Gathered {
  readonly workspaceId: string;
  readonly brand: { readonly id: string; readonly slug: string };
  readonly styleVersion: number;
  readonly photo: Photo | null;
  readonly look: StoredLook;
  readonly drawing: Omit<BrandImageRequest, 'look' | 'photo'>;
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
  ref: { readonly workspaceId: string; readonly brandId: string },
  layout: string,
) {
  const saved = await savedLook(trx, ref);
  if (saved === null) throw refused({ path: 'body.brandId', code: 'style_missing' });
  if (!saved.layouts.includes(layout)) {
    throw refused({ path: 'body.layout', code: 'layout_not_used' });
  }
  return saved;
}

async function photoOf(trx: TenantDb, workspaceId: string, photoId: string): Promise<Photo> {
  const id = decodePublicId('media', photoId);
  const row =
    id === null
      ? undefined
      : await trx
          .selectFrom('media_assets')
          .select(['id', 'storage_key', 'sha256', 'bytes', MARKED, ...ORIGINAL_COLUMNS])
          .where('workspace_id', '=', workspaceId)
          .where('id', '=', id)
          .where('kind', '=', 'image')
          .where('in_library', '=', true)
          .where('deleted_at', 'is', null)
          .executeTakeFirst();
  if (row === undefined || originalOf(row) !== 'stored') {
    throw refused({ path: 'body.photoId', code: 'photo_unknown' });
  }
  const { id: photo, storage_key, sha256, bytes, marked } = row;
  if (sha256 === null || bytes === null) throw new Error(`photo ${photo} is stored without a hash`);
  return { id: photo, storage_key, sha256, bytes, marked };
}

export async function gather(
  trx: TenantDb,
  { workspaceId, content, look }: Asked,
): Promise<Gathered> {
  const { brandId, photoId, layout, format, background, texts } = content;
  const brand = await activeBrand(trx, workspaceId, brandId);
  const ref = { workspaceId, brandId: brand.id };
  const source =
    look === undefined
      ? await usableLook(trx, ref, layout)
      : { version: 0, look: await unsavedLook(trx, ref, look) };
  return {
    workspaceId,
    brand,
    styleVersion: source.version,
    photo: photoId === undefined ? null : await photoOf(trx, workspaceId, photoId),
    look: source.look,
    drawing: { layout, format, background, texts },
  };
}

// The files of what was gathered, once its transaction has ended.
export async function requestOf(
  files: StoredFilesDeps,
  { workspaceId, drawing, look, photo }: Gathered,
): Promise<BrandImageRequest> {
  const bytes =
    photo === null ? null : await readStored(files, { workspaceId, kind: 'original' }, photo);
  if (photo !== null && bytes === null) {
    throw refused({ path: 'body.photoId', code: 'photo_damaged' });
  }
  return { ...drawing, look: await readLook(files, workspaceId, look), photo: bytes };
}
