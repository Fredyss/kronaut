import { createHash, randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import {
  type DrawnImage,
  ImageWorkerLateError,
  ImageWorkersBusyError,
  LogoError,
  type MediaStore,
  prepareLogo,
  storageKey,
} from '@kronaut/media';
import { sql } from 'kysely';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { auditBrand, type BrandRef } from '../store.ts';
import { lockActiveBrand } from './brand-lock.ts';
import { UNUSED } from './unused-logos.ts';

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

const MAX_UNUSED = 20;

const LOGO_MESSAGES = {
  unsupported: 'A logo is a PNG or WebP image.',
  undecodable: 'The logo is corrupt or truncated.',
  too_many_pixels: 'The logo has more than 25 megapixels.',
  empty: 'The logo is fully transparent.',
  too_narrow: 'The logo is too small or too narrow.',
} as const;

export async function drawableLogo(bytes: Uint8Array): Promise<DrawnImage> {
  if (bytes.byteLength > LOGO_MAX_BYTES) {
    throw new HttpError('payload_too_large', 'A logo has at most 2 MiB.');
  }
  try {
    return await prepareLogo(bytes);
  } catch (error) {
    if (error instanceof ImageWorkerLateError) {
      throw new HttpError('unavailable', 'The logo took too long to read.', {
        details: [{ path: 'body.dataBase64', code: 'took_too_long' }],
      });
    }
    if (error instanceof ImageWorkersBusyError) {
      throw new HttpError('unavailable', 'Too many images are being made; try again shortly.');
    }
    if (!(error instanceof LogoError)) throw error;
    const code = error.kind === 'unsupported' ? 'unsupported_media_type' : 'unprocessable';
    throw new HttpError(code, LOGO_MESSAGES[error.kind], {
      details: [{ path: 'body.dataBase64', code: `logo_${error.kind}` }],
    });
  }
}

async function unusedCount(trx: TenantDb, { workspaceId, brandId }: BrandRef): Promise<number> {
  const { rows } = await sql<{ n: number }>`
    SELECT count(*)::int AS n FROM brand_logos l
     WHERE l.workspace_id = ${workspaceId} AND l.brand_id = ${brandId} AND ${UNUSED}`.execute(trx);
  return rows[0]?.n ?? 0;
}

export async function addLogo(
  trx: TenantDb,
  ctx: RequestContext,
  { ref, store }: { readonly ref: BrandRef; readonly store: MediaStore },
  logo: DrawnImage,
) {
  await lockActiveBrand(trx, ref);
  if ((await unusedCount(trx, ref)) >= MAX_UNUSED) {
    throw new HttpError('conflict', 'The brand has too many unused logos; they go after a day.', {
      details: [{ path: 'body.dataBase64', code: 'too_many_logos' }],
    });
  }
  const id = randomUUID();
  const owner = createHash('sha256').update(`brand_logo:${id}`).digest();
  const key = storageKey(ref.workspaceId, owner, 'png');
  const sha256 = createHash('sha256').update(logo.bytes).digest();
  await lockStorageKeys(trx, [key]);
  const { bytes } = await store.put(key, logo.bytes, sha256);
  const row = await trx
    .insertInto('brand_logos')
    .values({
      id,
      workspace_id: ref.workspaceId,
      brand_id: ref.brandId,
      storage_key: key,
      sha256,
      bytes,
      width: logo.width,
      height: logo.height,
    })
    .returning(['id', 'storage_key', 'width', 'height'])
    .executeTakeFirstOrThrow();
  await auditBrand(trx, ctx, { ref, action: 'brand.logo_added', args: {} });
  return row;
}
