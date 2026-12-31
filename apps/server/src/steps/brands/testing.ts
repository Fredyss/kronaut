import { decodePublicId } from '@kronaut/core';
import { expect } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  call,
  fake,
  internal,
  owner,
  ownerAuth,
  publishNow,
  SYSTEM,
} from '../../flow/posts/testing.ts';

export interface BrandDto {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly archivedAt: string | null;
  readonly channelCount: number;
}

export async function newBrand(name: string): Promise<BrandDto> {
  const response = await call('POST', 'brands', ownerAuth, { name });
  expect(response.status).toBe(201);
  return (await response.json()) as BrandDto;
}

export function assignCall(channelId: string, brandId: string | null) {
  return call('PUT', `channels/${channelId}/brand`, ownerAuth, { brandId });
}

export async function assign(channelId: string, brand: BrandDto | null): Promise<void> {
  expect((await assignCall(channelId, brand?.id ?? null)).status).toBe(200);
}

export async function postBrandOf(post: PostDto): Promise<string | null> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('posts')
      .select('brand_id')
      .where('id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
  return row.brand_id;
}

export function internalBrand(brand: BrandDto): string {
  return decodePublicId('brand', brand.id) ?? '';
}

export async function runDestination(destinationId: string): Promise<void> {
  const id = decodePublicId('destination', destinationId) ?? '';
  fake.script({ kind: 'publish', remoteId: `r-${id}` });
  await publishNow(id);
}
