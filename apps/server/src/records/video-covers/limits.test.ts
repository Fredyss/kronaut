import type { PostTypeSpec, PublishItem } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { withoutRefusedCover } from './limits.ts';

const LIMITS = { mimes: ['image/png'], maxBytes: 10, shows: [] };
const typeWith = (cover: object) => ({ media: { video: { cover } } }) as unknown as PostTypeSpec;

const itemWith = (mime: string, bytes: number) =>
  ({ media: [{ id: 'video', cover: { id: 'cover', mime, bytes } }] }) as unknown as PublishItem;

describe('a cover outside the limits', () => {
  const later = typeWith({ ...LIMITS, afterwards: true });

  it.each([
    ['image/webp', 10],
    ['image/png', 11],
  ])('is left out where it has its own result (%s, %i bytes)', (mime, bytes) => {
    expect(withoutRefusedCover(later, itemWith(mime, bytes)).media).toEqual([{ id: 'video' }]);
  });

  it('stays when the network takes it', () => {
    const item = itemWith('image/png', 10);
    expect(withoutRefusedCover(later, item)).toEqual(item);
  });

  it('stays where it goes out with the post, so the network can refuse both', () => {
    const item = itemWith('image/webp', 11);
    expect(withoutRefusedCover(typeWith(LIMITS), item)).toEqual(item);
  });
});
