import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';
import { type BrandRef, lockBrand } from '../store.ts';

export async function lockActiveBrand(trx: TenantDb, ref: BrandRef): Promise<void> {
  const brand = await lockBrand(trx, ref);
  if (brand.archived_at !== null) {
    throw new HttpError('brand_archived', 'Restore the brand before you change its style.');
  }
}
